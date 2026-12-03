import { NextResponse } from "next/server";
import { eq, and, gte, desc } from "drizzle-orm";
import { db } from "@/db";
import { schools, crmStages, admissionEnquiries } from "@/db/schema";
import { publicEnquirySchema } from "@/lib/validators";
import { getClientIp, checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);

  // 1. IP rate limit: max 10 submissions per 15 minutes
  const ipLimit = checkRateLimit(`public-enquiry:ip:${ip}`, 10, 15 * 60 * 1000);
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

    // 4. Duplicate submission guard (same school + phone within 2 minutes)
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    const [recentDuplicate] = await db
      .select({ id: admissionEnquiries.id })
      .from(admissionEnquiries)
      .where(
        and(
          eq(admissionEnquiries.schoolId, school.id),
          eq(admissionEnquiries.phone, data.phone),
          gte(admissionEnquiries.createdAt, twoMinutesAgo)
        )
      )
      .orderBy(desc(admissionEnquiries.createdAt))
      .limit(1);

    if (recentDuplicate) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    // 5. Fetch initial stage for this school
    const [firstStage] = await db
      .select({ id: crmStages.id })
      .from(crmStages)
      .where(and(eq(crmStages.schoolId, school.id), eq(crmStages.position, 1)))
      .limit(1);

    await db.insert(admissionEnquiries).values({
      schoolId: school.id,
      stageId: firstStage?.id ?? null,
      studentName: data.studentName,
      parentName: data.parentName,
      phone: data.phone,
      classApplyingFor: data.classApplyingFor,
      source: "website",
      notes: data.notes || null,
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("Public enquiry error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}