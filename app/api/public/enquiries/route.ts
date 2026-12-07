import { NextResponse } from "next/server";
import type { z } from "zod";
import { db } from "@/prisma/db";
import {
  publicEnquirySchema,
  type enquiryDetailsSchema,
} from "@/lib/validators";
import { getClientIp, checkDistributedRateLimit } from "@/lib/rate-limit";
import type { SchoolType } from "@/types/school";
import { resolvePublicTenantFromRequest } from "@/lib/tenant";
import crypto from "crypto";
import { requirePublicTenant } from "@/lib/guards";

type EnquiryDetails = z.infer<typeof enquiryDetailsSchema>;

function buildEnquiryIdempotencyKey(
  schoolId: string,
  phone: string,
  studentName: string,
): string {
  const twoMinBucket = Math.floor(Date.now() / (2 * 60 * 1000));
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const cleanName = studentName.trim().toLowerCase().replace(/\s+/g, " ");

  return crypto
    .createHash("sha256")
    .update(`${schoolId}:${cleanPhone}:${cleanName}:${twoMinBucket}`)
    .digest("hex");
}

function buildEnquiryNotes(
  schoolType: SchoolType,
  notes: string | undefined,
  details: EnquiryDetails | undefined,
): string | null {
  const lines: string[] = [];

  if (schoolType === "preschool") {
    if (details?.childDob) lines.push(`Child DOB: ${details.childDob}`);
    if (details?.trialClassRequested) lines.push("Trial Class: Requested");
  } else if (schoolType === "k12") {
    if (details?.previousSchool) {
      lines.push(`Previous School: ${details.previousSchool}`);
    }
  } else if (schoolType === "college") {
    if (details?.lastQualification) {
      lines.push(`Last Qualification: ${details.lastQualification}`);
    }
    if (details?.entranceScore) {
      lines.push(`Entrance Score: ${details.entranceScore}`);
    }
  }

  if (notes?.trim()) lines.push(notes.trim());

  return lines.length > 0 ? lines.join(" | ") : null;
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  
  // 1. IP rate limit: max 10 submissions per 15 minutes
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
        headers: { "Retry-After": String(ipLimit.retryAfterSec) },
      },
    );
  }
  
  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
    }
    
    const parsed = publicEnquirySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid form data" },
        { status: 400 },
      );
    }
    
    const data = parsed.data;
    
    // 2. Honeypot check
    if (data.website && data.website.trim().length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }
    
    // 3. Resolve active tenant from trusted request domain/host
    const tenant = await requirePublicTenant(req);
    if (!tenant.ok) return tenant.response;
    const { school } = tenant;
 
    if (!school) {
      return NextResponse.json(
        { error: "Institution not found or inactive" },
        { status: 404 },
      );
    }

    if (!school.enabledModules?.admissionCrm) {
      return NextResponse.json(
        { error: "Admissions are currently closed for this school" },
        { status: 403 },
      );
    }

    const schoolType = school.schoolType;

    // 3.5 Category-specific required field validation
    if (schoolType === "preschool" && !data.details?.childDob) {
      return NextResponse.json(
        { error: "Child's date of birth is required" },
        { status: 400 },
      );
    }
    if (schoolType === "college" && !data.details?.lastQualification) {
      return NextResponse.json(
        { error: "Last qualification is required" },
        { status: 400 },
      );
    }

    // 4. Fetch initial stage for this school
    const firstStage = await db.orm.public.CrmStages.select("id")
      .where({ schoolId: school.id, position: 1 })
      .first();

    const idempotencyKey = buildEnquiryIdempotencyKey(
      school.id,
      data.phone,
      data.studentName,
    );

    const formattedNotes = buildEnquiryNotes(
      schoolType,
      data.notes,
      data.details,
    );

    const result = await db.transaction(async (tx) => {
      const existing = await tx.orm.public.AdmissionEnquiries.select("id")
        .where({ idempotencyKey })
        .first();

      if (existing) {
        return { duplicate: true as const };
      }

      const inserted = await tx.orm.public.AdmissionEnquiries.create({
        schoolId: school.id,
        studentName: data.studentName,
        parentName: data.parentName,
        phone: data.phone,
        classApplyingFor: data.classApplyingFor,
        source: "website",
        stageId: firstStage?.id ?? null,
        notes: formattedNotes,
        idempotencyKey,
      });

      await tx.orm.public.EnquiryLogs.create({
        schoolId: school.id,
        enquiryId: inserted.id,
        userId: null,
        action: "created",
        remark: "Enquiry submitted via public website form",
      });

      return { duplicate: false as const, lead: inserted };
    });

    if (result.duplicate) {
      return NextResponse.json(
        { ok: true, duplicate: true, message: "Enquiry already received." },
        { status: 200 },
      );
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err: unknown) {
    const pgError = err as { code?: string; cause?: { code?: string } };
    if (pgError?.code === "23505" || pgError?.cause?.code === "23505") {
      return NextResponse.json(
        { ok: true, duplicate: true, message: "Enquiry already received." },
        { status: 200 },
      );
    }

    console.error("Public enquiry error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
