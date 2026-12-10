import crypto from "crypto";
import { db } from "@/prisma/db";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";
import { requirePublicTenant } from "@/lib/guards";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseEnquiryMetadata, publicEnquirySchema } from "@/lib/validators";

function buildEnquiryIdempotencyKey(
  schoolId: string,
  cleanPhone: string,
  studentName: string,
): string {
  const twoMinBucket = Math.floor(Date.now() / (2 * 60 * 1000));
  const cleanName = studentName.trim().toLowerCase().replace(/\s+/g, " ");

  return crypto
    .createHash("sha256")
    .update(`${schoolId}:${cleanPhone}:${cleanName}:${twoMinBucket}`)
    .digest("hex");
}

function stripEmptyDetails(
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

export async function POST(req: Request) {
  const ip = getClientIp(req);

  // 1. Per-IP rate limit: max 10 submissions per 15 minutes
  const ipLimit = await checkDistributedRateLimit(
    `public-enquiry:ip:${ip}`,
    10,
    15 * 60 * 1000,
  );
  if (!ipLimit.allowed) {
    return jsonError(
      "Too many enquiries submitted. Please try again later.",
      429,
      { "Retry-After": String(ipLimit.retryAfterSec) },
    );
  }

  try {
    const body = await parseJsonBody(req);
    if (!body.ok) return body.response;

    const parsed = publicEnquirySchema.safeParse(body.data);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message || "Invalid form data",
        400,
      );
    }

    const data = parsed.data;

    // 2. Honeypot check (silently accept bots without DB writes)
    if (data.website && data.website.trim().length > 0) {
      return jsonOk({ ok: true }, 201);
    }

    const digits = data.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      return jsonError("Enter a valid 10-digit phone number", 400);
    }
    const cleanPhone = digits.slice(-10);

    // 3. Resolve active tenant from trusted request host / same-origin referer path
    const tenant = await requirePublicTenant(req);
    if (!tenant.ok) return tenant.response;
    const { school } = tenant;

    // Secondary per-tenant flood guard (60 submissions per 15 min per school)
    const schoolLimit = await checkDistributedRateLimit(
      `public-enquiry:school:${school.id}`,
      60,
      15 * 60 * 1000,
    );
    if (!schoolLimit.allowed) {
      return jsonError(
        "Too many enquiries right now. Please try again shortly.",
        429,
        { "Retry-After": String(schoolLimit.retryAfterSec) },
      );
    }

    if (!school.enabledModules?.admissionCrm) {
      return jsonError(
        "Admissions are currently closed for this school",
        403,
      );
    }

    const schoolType = school.schoolType;
    const normalizedDetails = stripEmptyDetails(data.details);

    const metaResult = parseEnquiryMetadata(schoolType, normalizedDetails);
    if (!metaResult.success) {
      return jsonError(
        metaResult.error.issues[0]?.message || "Invalid category details",
        400,
      );
    }

    if (
      schoolType === "preschool" &&
      (!("childDob" in metaResult.data) || !metaResult.data.childDob)
    ) {
      return jsonError("Child's date of birth is required", 400);
    }
    if (
      schoolType === "college" &&
      (!("lastQualification" in metaResult.data) ||
        !metaResult.data.lastQualification)
    ) {
      return jsonError("Last qualification is required", 400);
    }

    const idempotencyKey = buildEnquiryIdempotencyKey(
      school.id,
      cleanPhone,
      data.studentName,
    );

    const result = await db.transaction(async (tx) => {
      const existing = await tx.orm.public.AdmissionEnquiries.select("id")
        .where({ schoolId: school.id, idempotencyKey })
        .first();

      if (existing) {
        return { duplicate: true as const };
      }

      const firstStage = await tx.orm.public.CrmStages.select("id")
        .where({ schoolId: school.id })
        .orderBy((s) => s.position.asc())
        .first();

      const inserted = await tx.orm.public.AdmissionEnquiries.create({
        schoolId: school.id,
        studentName: data.studentName,
        parentName: data.parentName,
        phone: data.phone,
        classApplyingFor: data.classApplyingFor,
        source: "website",
        stageId: firstStage?.id ?? null,
        notes: data.notes?.trim() || null,
        metadata: metaResult.data,
        idempotencyKey,
      });

      await tx.orm.public.EnquiryLogs.create({
        schoolId: school.id,
        enquiryId: inserted.id,
        userId: null,
        action: "created",
        remark: "Enquiry submitted via public website form",
      });

      return { duplicate: false as const };
    });

    if (result.duplicate) {
      return jsonOk(
        { ok: true, duplicate: true, message: "Enquiry already received." },
        200,
      );
    }

    return jsonOk({ ok: true }, 201);
  } catch (err: unknown) {
    const pgError = err as { code?: string; cause?: { code?: string } };
    if (pgError?.code === "23505" || pgError?.cause?.code === "23505") {
      return jsonOk(
        { ok: true, duplicate: true, message: "Enquiry already received." },
        200,
      );
    }

    console.error("Public enquiry error:", err);
    return jsonError("Something went wrong. Please try again.", 500);
  }
}