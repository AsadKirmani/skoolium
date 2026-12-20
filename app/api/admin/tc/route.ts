import { z } from "zod";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { requireAdmin } from "@/lib/guards";
import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
} from "@/lib/api-helpers";
import { buildCursorPage, parseCursorPageParams } from "@/lib/pagination";
import { safeUrlOrPathSchema } from "@/lib/validators";
import { deleteTenantObject } from "@/lib/storage";

const PRIVATE_TC_FILENAME_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/i;

function isTenantPrivateTcKey(schoolId: string, value: string): boolean {
  const prefix = `tenants/${schoolId}/tc/`;
  if (!value.startsWith(prefix)) return false;
  return PRIVATE_TC_FILENAME_RE.test(value.slice(prefix.length));
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function buildCreateTcSchema(schoolId: string) {
  return z
    .object({
      tcNumber: z
        .string()
        .trim()
        .min(1, "TC number is required")
        .max(80)
        .transform((v) => v.replace(/\s+/g, " ").toUpperCase()),
      admissionNo: z
        .string()
        .trim()
        .min(1, "Admission number is required")
        .max(80)
        .transform((v) => v.replace(/\s+/g, " ")),
      studentName: z
        .string()
        .trim()
        .min(2, "Student name is required")
        .max(120),
      fatherName: z
        .string()
        .trim()
        .min(2, "Father's name is required")
        .max(120),
      classLastStudied: z
        .string()
        .trim()
        .min(1, "Class last studied is required")
        .max(50),
      issueDate: z.string().trim().min(2, "Issue date is required").max(40),
      fileUrl: z
        .string()
        .trim()
        .max(500, "File reference is too long")
        .refine(
          (val) =>
            val === "" ||
            isTenantPrivateTcKey(schoolId, val) ||
            safeUrlOrPathSchema.safeParse(val).success,
          {
            message: "File must be an uploaded TC PDF or a valid https:// URL",
          },
        )
        .optional()
        .nullable()
        .transform((v) => (v && v.length > 0 ? v : null)),
      isVerified: z.boolean().default(true),
    })
    .strict();
}

function buildUpdateTcSchema(schoolId: string) {
  return z
    .object({
      id: z.string().uuid("Invalid record ID"),
      tcNumber: z
        .string()
        .trim()
        .min(1, "TC number is required")
        .max(80)
        .transform((v) => v.replace(/\s+/g, " ").toUpperCase())
        .optional(),
      admissionNo: z
        .string()
        .trim()
        .min(1, "Admission number is required")
        .max(80)
        .transform((v) => v.replace(/\s+/g, " "))
        .optional(),
      studentName: z
        .string()
        .trim()
        .min(2, "Student name is required")
        .max(120)
        .optional(),
      fatherName: z
        .string()
        .trim()
        .min(2, "Father's name is required")
        .max(120)
        .optional(),
      classLastStudied: z
        .string()
        .trim()
        .min(1, "Class last studied is required")
        .max(50)
        .optional(),
      issueDate: z
        .string()
        .trim()
        .min(2, "Issue date is required")
        .max(40)
        .optional(),
      fileUrl: z
        .string()
        .trim()
        .max(500, "File reference is too long")
        .refine(
          (val) =>
            val === "" ||
            isTenantPrivateTcKey(schoolId, val) ||
            safeUrlOrPathSchema.safeParse(val).success,
          {
            message: "File must be an uploaded TC PDF or a valid https:// URL",
          },
        )
        .nullable()
        .transform((v) => (v && v.length > 0 ? v : null))
        .optional(),
      isVerified: z.boolean().optional(),
    })
    .strict();
}

export async function GET(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.view",
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId || !auth.tenantDb) {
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
  const statusFilter = searchParams.get("status")?.trim() ?? "all";

  if (!["all", "verified", "unverified"].includes(statusFilter)) {
    return jsonError("Invalid status filter", 400);
  }

  try {
    const hasStatusFilter = statusFilter !== "all";
    const hasSearchFilter = Boolean(rawQuery);

    const filteredQuery =
      hasStatusFilter || hasSearchFilter
        ? auth.tenantDb.orm.public.TcRecords.where((t) => {
            const conditions = [];

            if (statusFilter === "verified") {
              conditions.push(t.isVerified.eq(true));
            } else if (statusFilter === "unverified") {
              conditions.push(t.isVerified.eq(false));
            }

            if (hasSearchFilter) {
              const pattern = `%${escapeLikePattern(rawQuery)}%`;
              conditions.push(
                or(
                  t.tcNumber.ilike(pattern),
                  t.admissionNo.ilike(pattern),
                  t.studentName.ilike(pattern),
                  t.fatherName.ilike(pattern),
                ),
              );
            }

            return conditions.length === 1 ? conditions[0] : and(...conditions);
          })
        : auth.tenantDb.orm.public.TcRecords;

    const baseQuery = filteredQuery.orderBy([
      (t) => t.createdAt.desc(),
      (t) => t.id.desc(),
    ]);

    const rawRecords = await (pageParams.cursor
      ? baseQuery.cursor(pageParams.cursor)
      : baseQuery
    )
      .limit(pageParams.limit + 1)
      .all();

    const { items: records, nextCursor, hasMore } = buildCursorPage(
      rawRecords,
      pageParams.limit,
    );

    return jsonOk({ records, nextCursor, hasMore });
  } catch (err) {
    console.error("GET TC records error:", err);
    return jsonError("Failed to load TC records", 500);
  }
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = buildCreateTcSchema(schoolId).safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid TC record data",
      400,
    );
  }

  try {
    const escapedTc = escapeLikePattern(parsed.data.tcNumber);
    const duplicate = await auth.tenantDb.orm.public.TcRecords.select("id")
      .where((t) => t.tcNumber.ilike(escapedTc))
      .first();

    if (duplicate) {
      return jsonError(
        "A Transfer Certificate with this TC Number already exists for your school",
        409,
      );
    }

    const created = await auth.tenantDb.orm.public.TcRecords.create({
      ...parsed.data,
    });

    return jsonOk({ record: created }, 201);
  } catch (err: unknown) {
    const pgError = err as { code?: string; cause?: { code?: string } };
    if (pgError?.code === "23505" || pgError?.cause?.code === "23505") {
      return jsonError(
        "A Transfer Certificate with this TC Number already exists for your school",
        409,
      );
    }
    console.error("Create TC error:", err);
    return jsonError("Failed to save TC record", 500);
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = buildUpdateTcSchema(schoolId).safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid update payload",
      400,
    );
  }

  const { id, ...rest } = parsed.data;
  const updates = Object.fromEntries(
    Object.entries(rest).filter(([, v]) => v !== undefined),
  );

  if (Object.keys(updates).length === 0) {
    return jsonError("No fields provided to update", 400);
  }

  try {
    const existing = await auth.tenantDb.orm.public.TcRecords.select(
      "id",
      "tcNumber",
      "fileUrl",
    )
      .where({ id })
      .first();

    if (!existing) {
      return jsonError("TC record not found", 404);
    }

    if (
      typeof updates.tcNumber === "string" &&
      updates.tcNumber.toLowerCase() !== existing.tcNumber.toLowerCase()
    ) {
      const escapedTc = escapeLikePattern(updates.tcNumber);
      const duplicate = await auth.tenantDb.orm.public.TcRecords.select("id")
        .where((t) => t.tcNumber.ilike(escapedTc))
        .first();

      if (duplicate && duplicate.id !== existing.id) {
        return jsonError(
          "A Transfer Certificate with this TC Number already exists for your school",
          409,
        );
      }
    }

    const updated = await auth.tenantDb.orm.public.TcRecords.where({
      id: existing.id,
    }).update(updates);

    if (!updated) {
      return jsonError("TC record not found", 404);
    }

    if (
      "fileUrl" in updates &&
      existing.fileUrl &&
      existing.fileUrl !== updates.fileUrl &&
      isTenantPrivateTcKey(schoolId, existing.fileUrl)
    ) {
      try {
        await deleteTenantObject(schoolId, existing.fileUrl, "private");
      } catch (storageErr) {
        console.warn("Failed to delete replaced TC PDF from R2:", storageErr);
      }
    }

    return jsonOk({ record: updated });
  } catch (err: unknown) {
    const pgError = err as { code?: string; cause?: { code?: string } };
    if (pgError?.code === "23505" || pgError?.cause?.code === "23505") {
      return jsonError(
        "A Transfer Certificate with this TC Number already exists for your school",
        409,
      );
    }
    console.error("PATCH TC error:", err);
    return jsonError("Failed to update TC record", 500);
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.delete",
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const target = await parseDeleteId(req, "TC record ID");
  if (!target.ok) return target.response;

  try {
    const existing = await auth.tenantDb.orm.public.TcRecords.select(
      "id",
      "fileUrl",
    )
      .where({ id: target.id })
      .first();

    if (!existing) {
      return jsonError("TC record not found", 404);
    }

    await auth.tenantDb.orm.public.TcRecords.where({
      id: existing.id,
    }).delete();

    if (existing.fileUrl && isTenantPrivateTcKey(schoolId, existing.fileUrl)) {
      try {
        await deleteTenantObject(schoolId, existing.fileUrl, "private");
      } catch (storageErr) {
        console.warn("Failed to delete orphaned TC PDF from R2:", storageErr);
      }
    }

    return jsonOk({ ok: true });
  } catch (err) {
    console.error("DELETE TC error:", err);
    return jsonError("Failed to delete TC record", 500);
  }
}