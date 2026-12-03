import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { schools, crmStages, admissionEnquiries } from "@/db/schema";
import { publicEnquirySchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = publicEnquirySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid form data" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Honeypot check: bot ne fill kiya toh silently success return kar do, DB me mat daalo
    if (data.website && data.website.trim().length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    // Verify school exists, is active, and has CRM enabled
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

    // School ka default Stage 1 ("New Enquiry") fetch karo
    const [firstStage] = await db
      .select({ id: crmStages.id })
      .from(crmStages)
      .where(and(eq(crmStages.schoolId, school.id), eq(crmStages.position, 1)))
      .limit(1);

    const [created] = await db
      .insert(admissionEnquiries)
      .values({
        schoolId: school.id,
        stageId: firstStage?.id ?? null,
        studentName: data.studentName,
        parentName: data.parentName,
        phone: data.phone,
        classApplyingFor: data.classApplyingFor,
        source: "website",
        notes: data.notes || null,
      })
      .returning({ id: admissionEnquiries.id });

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    console.error("Public enquiry error:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}