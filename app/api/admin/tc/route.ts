import { z } from "zod";
import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/guards";
import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
} from "@/lib/api-helpers";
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

const toggleTcVerifiedSchema = z
  .object({
    id: z.string().uuid("Invalid record ID"),
    isVerified: z.boolean(),
  })
  .strict();

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) return jsonError("School scope missing", 403);

  try {
    const records = await db.orm.public.TcRecords.where({ schoolId })
      .orderBy((t) => t.createdAt.desc())
      .all();

    return jsonOk({ records });
  } catch (err) {
    console.error("GET TC records error:", err);
    return jsonError("Failed to load TC records", 500);
  }
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) return jsonError("School scope missing", 403);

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
    // Prevent case-insensitive TC duplicates (public lookup uses ILIKE)
    const escapedTc = escapeLikePattern(parsed.data.tcNumber);
    const duplicate = await db.orm.public.TcRecords.select("id")
      .where((t) => and(t.schoolId.eq(schoolId), t.tcNumber.ilike(escapedTc)))
      .first();

    if (duplicate) {
      return jsonError(
        "A Transfer Certificate with this TC Number already exists for your school",
        409,
      );
    }

    const created = await db.orm.public.TcRecords.create({
      schoolId,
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
    roles: ["school_admin", "cms_manager"],
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) return jsonError("School scope missing", 403);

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
    const existing = await db.orm.public.TcRecords.select(
      "id",
      "tcNumber",
      "fileUrl",
    )
      .where({ id, schoolId })
      .first();

    if (!existing) {
      return jsonError("TC record not found", 404);
    }

    if (
      typeof updates.tcNumber === "string" &&
      updates.tcNumber.toLowerCase() !== existing.tcNumber.toLowerCase()
    ) {
      const escapedTc = escapeLikePattern(updates.tcNumber);
      const duplicate = await db.orm.public.TcRecords.select("id")
        .where((t) => and(t.schoolId.eq(schoolId), t.tcNumber.ilike(escapedTc)))
        .first();

      if (duplicate && duplicate.id !== existing.id) {
        return jsonError(
          "A Transfer Certificate with this TC Number already exists for your school",
          409,
        );
      }
    }

    const updated = await db.orm.public.TcRecords.where({
      id: existing.id,
      schoolId,
    }).update(updates);

    if (!updated) {
      return jsonError("TC record not found", 404);
    }

    // Best-effort cleanup if the private R2 PDF was replaced or cleared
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
    roles: ["school_admin", "cms_manager"],
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) return jsonError("School scope missing", 403);

  const target = await parseDeleteId(req, "TC record ID");
  if (!target.ok) return target.response;

  try {
    const existing = await db.orm.public.TcRecords.select("id", "fileUrl")
      .where({ id: target.id, schoolId })
      .first();

    if (!existing) {
      return jsonError("TC record not found", 404);
    }

    await db.orm.public.TcRecords.where({
      id: existing.id,
      schoolId,
    }).delete();

    // Best-effort cleanup of private R2 PDF after DB delete succeeds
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
