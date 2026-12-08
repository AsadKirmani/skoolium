import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/guards";
import { parseEnquiryMetadata } from "@/lib/validators";
import type { SchoolType } from "@/types/school";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const followUpDateSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Invalid follow-up date",
  })
  .transform((val) => new Date(val));

const createLeadSchema = z
  .object({
    studentName: z.string().trim().min(2, "Student name is required").max(100),
    parentName: z.string().trim().min(2, "Parent name is required").max(100),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{10,15}$/, "Valid phone number is required")
      .refine(
        (val) => val.replace(/\D/g, "").length >= 10,
        "Enter at least 10 digits for phone number",
      ),
    classApplyingFor: z.string().trim().min(1, "Class is required").max(60),
    source: z
      .enum(["website", "whatsapp", "walk_in", "call", "referral"])
      .default("walk_in"),
    stageId: z.string().uuid("Invalid stage ID").optional(),
    nextFollowUpAt: z
      .union([followUpDateSchema, z.literal(""), z.null()])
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
      .union([followUpDateSchema, z.literal(""), z.null()])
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

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "crm_manager"],

  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId!;

  const [leads, stages, allStaff] = await Promise.all([
    db.orm.public.AdmissionEnquiries.where({ schoolId })
      .orderBy((e) => e.createdAt.desc())
      .all(),
    db.orm.public.CrmStages.where({ schoolId })
      .orderBy((s) => s.position.asc())
      .all(),
    db.orm.public.Users.select("id", "name", "role")
      .where({ schoolId, isActive: true })
      .all(),
  ]);

  const staff = allStaff.filter((u) =>
    ["school_admin", "crm_manager"].includes(u.role),
  );

  return NextResponse.json(
    {
      leads,
      stages,
      staff,
      schoolType: auth.school?.schoolType ?? "k12",
      currentUser: {
        id: auth.session.userId,
        role: auth.session.role,
      },
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "crm_manager"],
   
  });
  if (!auth.ok) return auth.response;

  const parsed = createLeadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid lead payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const schoolId = auth.session.schoolId!;
  const userId = auth.session.userId;
  const data = parsed.data;
  const schoolType = (auth.school?.schoolType ?? "k12") as SchoolType;

  const metaResult = parseEnquiryMetadata(
    schoolType,
    stripEmptyMetadata(data.metadata),
  );
  if (!metaResult.success) {
    return NextResponse.json(
      {
        error:
          metaResult.error.issues[0]?.message || "Invalid category details",
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  // Verify stageId belongs to this school or fallback to lowest-position stage
  let validStageId: string | null = null;
  if (data.stageId) {
    const st = await db.orm.public.CrmStages.select("id")
      .where({ id: data.stageId, schoolId })
      .first();
    if (!st) {
      return NextResponse.json(
        { error: "Invalid pipeline stage" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    validStageId = st.id;
  } else {
    const firstStage = await db.orm.public.CrmStages.select("id")
      .where({ schoolId })
      .orderBy((s) => s.position.asc())
      .first();
    validStageId = firstStage?.id ?? null;
  }

  const created = await db.transaction(async (tx) => {
    const lead = await tx.orm.public.AdmissionEnquiries.create({
      schoolId,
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
      schoolId,
      enquiryId: lead.id,
      userId,
      action: "created",
      remark: `Enquiry created via ${data.source}`,
    });

    return lead;
  });

  return NextResponse.json(created, {
    status: 201,
    headers: NO_STORE_HEADERS,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "crm_manager"],
  });
  if (!auth.ok) return auth.response;

  const parsed = patchLeadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const schoolId = auth.session.schoolId!;
  const userId = auth.session.userId;
  const { id, stageId, assignedTo, nextFollowUpAt, remark } = parsed.data;

  let assignedStaffName: string | null = null;
  if (assignedTo) {
    const targetUser = await db.orm.public.Users.select(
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
      !["school_admin", "crm_manager"].includes(targetUser.role)
    ) {
      return NextResponse.json(
        {
          error:
            "Assigned staff must be an active admin or CRM manager in this school",
        },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    assignedStaffName = targetUser.name;
  }

  const existing = await db.orm.public.AdmissionEnquiries.where({
    id,
    schoolId,
  }).first();

  if (!existing) {
    return NextResponse.json(
      { error: "Enquiry not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  let nextStageName: string | null = null;
  if (stageId) {
    const targetStage = await db.orm.public.CrmStages.select("id", "name")
      .where({ id: stageId, schoolId })
      .first();

    if (!targetStage) {
      return NextResponse.json(
        { error: "Invalid pipeline stage for this school" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    nextStageName = targetStage.name;
  }

  const updates: {
    updatedAt: Date;
    stageId?: string;
    nextFollowUpAt?: Date | null;
    assignedTo?: string | null;
  } = {
    updatedAt: new Date(),
  };

  if (stageId !== undefined) updates.stageId = stageId;
  if (nextFollowUpAt !== undefined) updates.nextFollowUpAt = nextFollowUpAt;
  if (assignedTo !== undefined) updates.assignedTo = assignedTo;

  const updated = await db.transaction(async (tx) => {
    const row = await tx.orm.public.AdmissionEnquiries.where({
      id,
      schoolId,
    }).update(updates);

    const logParts: string[] = [];
    if (nextStageName && stageId !== existing.stageId) {
      logParts.push(`Stage -> ${nextStageName}`);
    }
    if (nextFollowUpAt !== undefined) {
      logParts.push(
        nextFollowUpAt instanceof Date
          ? `Follow-up set for ${nextFollowUpAt.toLocaleDateString("en-GB")}`
          : "Follow-up cleared",
      );
    }
    if (assignedTo !== undefined && assignedTo !== existing.assignedTo) {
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
        schoolId,
        enquiryId: row.id,
        userId,
        action: stageChanged ? "stage_change" : "follow_up",
        remark: logParts.join(" • "),
        nextFollowUpAt: nextFollowUpAt ?? null,
      });
    }

    return row;
  });

  return NextResponse.json(updated, { headers: NO_STORE_HEADERS });
}