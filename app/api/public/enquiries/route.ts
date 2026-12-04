import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { schools, crmStages, admissionEnquiries, enquiryLogs } from "@/db/schema";
import { publicEnquirySchema } from "@/lib/validators";
import { getClientIp, checkDistributedRateLimit } from "@/lib/rate-limit";
import crypto from "crypto";

function buildEnquiryIdempotencyKey(
  schoolId: string,
  phone: string,
  studentName: string
): string {
  const twoMinBucket = Math.floor(Date.now() / (2 * 60 * 1000));
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const cleanName = studentName.trim().toLowerCase().replace(/\s+/g, " ");

  return crypto
    .createHash("sha256")
    .update(`${schoolId}:${cleanPhone}:${cleanName}:${twoMinBucket}`)
    .digest("hex");
}


export async function POST(req: Request) {
  const ip = getClientIp(req);

  // 1. IP rate limit: max 10 submissions per 15 minutes
  const ipLimit = await checkDistributedRateLimit(`public-enquiry:ip:${ip}`, 10, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many enquiries submitted. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSec) },
      }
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
        { status: 400 }
      );
    }

    const data = parsed.data;

    // 2. Honeypot check
    if (data.website && data.website.trim().length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    // 3. Verify school exists, is active, and has CRM enabled
    const [school] = await db
      .select({ id: schools.id, enabledModules: schools.enabledModules })
      .from(schools)
      .where(and(eq(schools.id, data.schoolId), eq(schools.isActive, true)))
      .limit(1);

    if (!school || !school.enabledModules.admissionCrm) {
      return NextResponse.json(
        { error: "Admissions are currently closed for this school" },
        { status: 403 }
      );
    }

    // 4. Fetch initial stage for this school
    const [firstStage] = await db
      .select({ id: crmStages.id })
      .from(crmStages)
      .where(and(eq(crmStages.schoolId, school.id), eq(crmStages.position, 1)))
      .limit(1);

    const idempotencyKey = buildEnquiryIdempotencyKey(
  school.id,
  parsed.data.phone,
  parsed.data.studentName
);

const result = await db.transaction(async (tx) => {
  const [inserted] = await tx
    .insert(admissionEnquiries)
    .values({
      schoolId: school.id,
      studentName: parsed.data.studentName,
      parentName: parsed.data.parentName,
      phone: parsed.data.phone,
      classApplyingFor: parsed.data.classApplyingFor,
      source: "website",
      stageId: firstStage?.id ?? null,
      notes: parsed.data.notes ?? null,
      idempotencyKey,
    })
    .onConflictDoNothing({ target: admissionEnquiries.idempotencyKey })
    .returning();

  if (!inserted) {
    return { duplicate: true as const };
  }

  await tx.insert(enquiryLogs).values({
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
    { status: 200 }
  );
}

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("Public enquiry error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}