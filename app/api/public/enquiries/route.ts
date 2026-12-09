import crypto from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { parseEnquiryMetadata, publicEnquirySchema } from "@/lib/validators";
import { getClientIp, checkDistributedRateLimit } from "@/lib/rate-limit";
import { requirePublicTenant } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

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
    return NextResponse.json(
      { error: "Too many enquiries submitted. Please try again later." },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(ipLimit.retryAfterSec),
        },
      },
    );
  }

  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid form data" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const parsed = publicEnquirySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid form data" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const data = parsed.data;

    // 2. Honeypot check (silently accept bots without DB writes)
    if (data.website && data.website.trim().length > 0) {
      return NextResponse.json(
        { ok: true },
        { status: 201, headers: NO_STORE_HEADERS },
      );
    }

    const digits = data.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit phone number" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    const cleanPhone = digits.slice(-10);

    // 3. Resolve active tenant from trusted request host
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
      return NextResponse.json(
        { error: "Too many enquiries right now. Please try again shortly." },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(schoolLimit.retryAfterSec),
          },
        },
      );
    }

    if (!school.enabledModules?.admissionCrm) {
      return NextResponse.json(
        { error: "Admissions are currently closed for this school" },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    const schoolType = school.schoolType;
    const normalizedDetails = stripEmptyDetails(data.details);

    const metaResult = parseEnquiryMetadata(schoolType, normalizedDetails);
    if (!metaResult.success) {
      return NextResponse.json(
        {
          error:
            metaResult.error.issues[0]?.message || "Invalid category details",
        },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    if (
      schoolType === "preschool" &&
      (!("childDob" in metaResult.data) || !metaResult.data.childDob)
    ) {
      return NextResponse.json(
        { error: "Child's date of birth is required" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    if (
      schoolType === "college" &&
      (!("lastQualification" in metaResult.data) ||
        !metaResult.data.lastQualification)
    ) {
      return NextResponse.json(
        { error: "Last qualification is required" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const idempotencyKey = buildEnquiryIdempotencyKey(
      school.id,
      cleanPhone,
      data.studentName,
    );

    const result = await db.transaction(async (tx) => {
      // Strictly tenant-scoped idempotency check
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
      return NextResponse.json(
        { ok: true, duplicate: true, message: "Enquiry already received." },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      { ok: true },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (err: unknown) {
    const pgError = err as { code?: string; cause?: { code?: string } };
    if (pgError?.code === "23505" || pgError?.cause?.code === "23505") {
      return NextResponse.json(
        { ok: true, duplicate: true, message: "Enquiry already received." },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    }

    console.error("Public enquiry error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}