import { and, or } from "@prisma/orm-postgres/orm-client";
import { z } from "zod";
import { controlDb } from "@/lib/prisma/resolver";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";
import { formatDateIst, isoDateTimeSchema } from "@/lib/date-utils";
import { requireAdmin } from "@/lib/guards";
import { buildCursorPage, parseCursorPageParams } from "@/lib/pagination";
import { parseEnquiryMetadata, indianPhoneSchema, ENQUIRY_SOURCES} from "@/lib/validators";
import type { SchoolType } from "@/types/school";
import type { UserRole } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

const createLeadSchema = z
  .object({
    studentName: z.string().trim().min(2, "Student name is required").max(100),
    parentName: z.string().trim().min(2, "Parent name is required").max(100),
    phone: indianPhoneSchema,
    classApplyingFor: z.string().trim().min(1, "Class is required").max(60),
    source: z
      .enum(["website", "whatsapp", "walk_in", "call", "referral"])
      .default("walk_in"),
    stageId: z.string().uuid("Invalid stage ID").optional(),
    nextFollowUpAt: z
      .union([isoDateTimeSchema, z.literal(""), z.null()])
      .optional()
      .transform((val) => (val instanceof Date ? val : null)),
    notes: z.string().trim().max(500).optional().nullable(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

const patchLeadSchema = z
  .object({
    id: z.string().uuid("Invalid enquiry ID"),
    stageId: z.string().uuid("Invalid stage ID").optional(),
    assignedTo: z.string().uuid("Invalid staff ID").nullable().optional(),
    nextFollowUpAt: z
      .union([isoDateTimeSchema, z.literal(""), z.null()])
      .optional()
      .transform((val) => {
        if (val === undefined) return undefined;
        return val instanceof Date ? val : null;
      }),
    remark: z.string().trim().max(300).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.stageId !== undefined ||
      data.assignedTo !== undefined ||
      data.nextFollowUpAt !== undefined ||
      Boolean(data.remark),
    { message: "Provide at least one field to update" },
  );

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function stripEmptyMetadata(
  raw: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (!raw) return {};
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "string" && value.trim() === "") continue;
    cleaned[key] = value;
  }
  return cleaned;
}

export async function GET(req: Request) {
  const auth = await requireAdmin({
    permission: "crm.enquiries.view_all",
    module: "admissionCrm",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const pageParams = parseCursorPageParams(req.url, {
    defaultLimit: 50,
    maxLimit: 100,
  });
  if (!pageParams.ok) {
    return jsonError(pageParams.error, 400);
  }

  const { searchParams } = new URL(req.url);
  const rawQuery = searchParams.get("q")?.trim().slice(0, 100) ?? "";
  const rawStageId = searchParams.get("stageId")?.trim() ?? "";

  if (
    rawStageId &&
    rawStageId !== "all" &&
    !z.string().uuid().safeParse(rawStageId).success
  ) {
    return jsonError("Invalid stage filter", 400);
  }

  const schoolId = auth.session.schoolId;
  const hasStageFilter = Boolean(rawStageId && rawStageId !== "all");
  const hasSearchFilter = Boolean(rawQuery);

  const filteredLeadsQuery =
    hasStageFilter || hasSearchFilter
      ? auth.tenantDb.orm.public.AdmissionEnquiries.where((e) => {
          const conditions = [];

          if (hasStageFilter) {
            conditions.push(e.stageId.eq(rawStageId));
          }

          if (hasSearchFilter) {
            const pattern = `%${escapeLikePattern(rawQuery)}%`;
            conditions.push(
              or(
                e.studentName.ilike(pattern),
                e.parentName.ilike(pattern),
                e.phone.ilike(pattern),
              ),
            );
          }

          return conditions.length === 1 ? conditions[0] : and(...conditions);
        })
      : auth.tenantDb.orm.public.AdmissionEnquiries;

  const baseLeadsQuery = filteredLeadsQuery.orderBy([
    (e) => e.createdAt.desc(),
    (e) => e.id.desc(),
  ]);

  const pagedLeadsQuery = pageParams.cursor
    ? baseLeadsQuery.cursor(pageParams.cursor)
    : baseLeadsQuery;

  const [rawLeads, stages, allStaff] = await Promise.all([
    pagedLeadsQuery.limit(pageParams.limit + 1).all(),
    auth.tenantDb.orm.public.CrmStages.orderBy((s) => s.position.asc()).all(),
    controlDb.orm.public.Users.select("id", "name", "role")
      .where({ schoolId, isActive: true })
      .all(),
  ]);

  const {
    items: pagedLeads,
    nextCursor,
    hasMore,
  } = buildCursorPage(rawLeads, pageParams.limit);

  // Expose `assignedTo` alongside `assignedToUserId` for existing CRM UI compatibility
  const leads = pagedLeads.map((lead) => ({
    ...lead,
    assignedTo: lead.assignedToUserId,
  }));

  const staff = allStaff.filter((u) =>
    hasPermission(u.role as UserRole, "crm.enquiries.update")
  );

  return jsonOk({
    leads,
    nextCursor,
    hasMore,
    stages,
    staff,
    schoolType: auth.school?.schoolType ?? "k12",
    currentUser: {
      id: auth.session.userId,
      role: auth.session.role,
    },
  });
}

export async function POST(req: Request) {
 const auth = await requireAdmin({
    permission: "crm.enquiries.create",
    module: "admissionCrm",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = createLeadSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid lead payload",
      400,
    );
  }

  const userId = auth.session.userId;
  const data = parsed.data;
  const schoolType = (auth.school?.schoolType ?? "k12") as SchoolType;

  const metaResult = parseEnquiryMetadata(
    schoolType,
    stripEmptyMetadata(data.metadata),
  );
  if (!metaResult.success) {
    return jsonError(
      metaResult.error.issues[0]?.message || "Invalid category details",
      400,
    );
  }

  let validStageId: string | null = null;
  if (data.stageId) {
    const st = await auth.tenantDb.orm.public.CrmStages.select("id")
      .where({ id: data.stageId })
      .first();
    if (!st) {
      return jsonError("Invalid pipeline stage", 400);
    }
    validStageId = st.id;
  } else {
    const firstStage = await auth.tenantDb.orm.public.CrmStages.select("id")
      .orderBy((s) => s.position.asc())
      .first();
    validStageId = firstStage?.id ?? null;
  }

  const created = await auth.tenantDb.transaction(async (tx) => {
    const lead = await tx.orm.public.AdmissionEnquiries.create({
      studentName: data.studentName,
      parentName: data.parentName,
      phone: data.phone,
      classApplyingFor: data.classApplyingFor,
      source: data.source,
      stageId: validStageId,
      nextFollowUpAt: data.nextFollowUpAt,
      notes: data.notes?.trim() || null,
      metadata: metaResult.data,
    });

    await tx.orm.public.EnquiryLogs.create({
      enquiryId: lead.id,
      userId,
      action: "created",
      remark: `Enquiry created via ${data.source}`,
    });

    return lead;
  });

  return jsonOk({ ...created, assignedTo: created.assignedToUserId }, 201);
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    permission: "crm.enquiries.update",
    module: "admissionCrm",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = patchLeadSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid update payload",
      400,
    );
  }

  const schoolId = auth.session.schoolId;
  const userId = auth.session.userId;
  const { id, stageId, assignedTo, nextFollowUpAt, remark } = parsed.data;
  if (
    assignedTo !== undefined &&
    !hasPermission(auth.session.role, "crm.enquiries.assign")
  ) {
    return jsonError("Forbidden: missing permission to assign enquiries", 403);
  }

  let assignedStaffName: string | null = null;
  if (assignedTo) {
    const targetUser = await controlDb.orm.public.Users.select(
      "id",
      "name",
      "role",
      "isActive",
    )
      .where({ id: assignedTo, schoolId })
      .first();

    if (
      !targetUser ||
      !targetUser.isActive ||
      !hasPermission(targetUser.role as UserRole, "crm.enquiries.update")
    ) {
      return jsonError(
        "Assigned staff must be an active admin or CRM manager in this school",
        400,
      );
    }
    assignedStaffName = targetUser.name;
  }

  const existing = await auth.tenantDb.orm.public.AdmissionEnquiries.where({
    id,
  }).first();

  if (!existing) {
    return jsonError("Enquiry not found", 404);
  }

  let nextStageName: string | null = null;
  if (stageId) {
    const targetStage = await auth.tenantDb.orm.public.CrmStages.select(
      "id",
      "name",
    )
      .where({ id: stageId })
      .first();

    if (!targetStage) {
      return jsonError("Invalid pipeline stage for this school", 400);
    }
    nextStageName = targetStage.name;
  }

  const updates: {
    updatedAt: Date;
    stageId?: string;
    nextFollowUpAt?: Date | null;
    assignedToUserId?: string | null;
  } = {
    updatedAt: new Date(),
  };

  if (stageId !== undefined) updates.stageId = stageId;
  if (nextFollowUpAt !== undefined) updates.nextFollowUpAt = nextFollowUpAt;
  if (assignedTo !== undefined) updates.assignedToUserId = assignedTo;

  const updated = await auth.tenantDb.transaction(async (tx) => {
    const row = await tx.orm.public.AdmissionEnquiries.where({
      id,
    }).update(updates);

    const logParts: string[] = [];
    if (nextStageName && stageId !== existing.stageId) {
      logParts.push(`Stage -> ${nextStageName}`);
    }
    if (nextFollowUpAt !== undefined) {
      const label = formatDateIst(nextFollowUpAt);
      logParts.push(
        nextFollowUpAt instanceof Date
          ? `Follow-up set for ${label}`
          : "Follow-up cleared",
      );
    }
    if (assignedTo !== undefined && assignedTo !== existing.assignedToUserId) {
      logParts.push(
        assignedStaffName
          ? `Assigned to ${assignedStaffName}`
          : "Unassigned lead",
      );
    }
    if (remark) {
      logParts.push(remark);
    }

    const stageChanged = Boolean(nextStageName && stageId !== existing.stageId);
    if (logParts.length > 0 && row) {
      await tx.orm.public.EnquiryLogs.create({
        enquiryId: row.id,
        userId,
        action: stageChanged ? "stage_change" : "follow_up",
        remark: logParts.join(" • "),
        nextFollowUpAt: nextFollowUpAt ?? null,
      });
    }

    return row;
  });

  if (!updated) {
    return jsonError("Enquiry not found", 404);
  }

  return jsonOk({ ...updated, assignedTo: updated.assignedToUserId });
}