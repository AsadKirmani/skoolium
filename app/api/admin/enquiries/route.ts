import { NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { admissionEnquiries, crmStages, enquiryLogs } from "@/db/schema";
import { requireSchoolAuth } from "@/lib/auth";

const createLeadSchema = z
  .object({
    studentName: z.string().trim().min(2).max(100),
    parentName: z.string().trim().min(2).max(100),
    phone: z.string().trim().regex(/^[0-9+\-\s]{10,15}$/),
    classApplyingFor: z.string().trim().min(1).max(40),
    source: z.enum(["website", "whatsapp", "walk_in", "call", "referral"]).default("walk_in"),
    stageId: z.string().uuid().optional(),
    nextFollowUpAt: z.string().optional().nullable(),
    notes: z.string().trim().max(500).optional().nullable(),
  })
  .strict();

const patchLeadSchema = z
  .object({
    id: z.string().uuid(),
    stageId: z.string().uuid().optional(),
    nextFollowUpAt: z.string().nullable().optional(),
    remark: z.string().trim().max(300).optional(),
  })
  .strict();

export async function GET() {
  const auth = await requireSchoolAuth(["school_admin", "counselor", "clerk"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const schoolId = auth.session.schoolId!;

  const [leads, stages, logs] = await Promise.all([
    db
      .select()
      .from(admissionEnquiries)
      .where(eq(admissionEnquiries.schoolId, schoolId))
      .orderBy(desc(admissionEnquiries.createdAt)),
    db.select().from(crmStages).where(eq(crmStages.schoolId, schoolId)),
    db
      .select()
      .from(enquiryLogs)
      .where(eq(enquiryLogs.schoolId, schoolId))
      .orderBy(desc(enquiryLogs.createdAt))
      .limit(100),
  ]);

  return NextResponse.json({ leads, stages, logs });
}

export async function POST(req: Request) {
  const auth = await requireSchoolAuth(["school_admin", "counselor", "clerk"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = createLeadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid lead payload" },
      { status: 400 }
    );
  }

  const schoolId = auth.session.schoolId!;
  const data = parsed.data;

  // Verify stageId belongs to this school or fallback to position 1
  let validStageId: string | null = null;
  if (data.stageId) {
    const [st] = await db
      .select({ id: crmStages.id })
      .from(crmStages)
      .where(and(eq(crmStages.id, data.stageId), eq(crmStages.schoolId, schoolId)))
      .limit(1);
    if (!st) {
      return NextResponse.json({ error: "Invalid pipeline stage" }, { status: 400 });
    }
    validStageId = st.id;
  } else {
    const [firstStage] = await db
      .select({ id: crmStages.id })
      .from(crmStages)
      .where(and(eq(crmStages.schoolId, schoolId), eq(crmStages.position, 1)))
      .limit(1);
    validStageId = firstStage?.id ?? null;
  }

  const followUpDate = data.nextFollowUpAt ? new Date(data.nextFollowUpAt) : null;

  const [created] = await db
    .insert(admissionEnquiries)
    .values({
      schoolId,
      stageId: validStageId,
      assignedTo: auth.session.userId,
      studentName: data.studentName,
      parentName: data.parentName,
      phone: data.phone,
      classApplyingFor: data.classApplyingFor,
      source: data.source,
      nextFollowUpAt: followUpDate && !Number.isNaN(followUpDate.getTime()) ? followUpDate : null,
      notes: data.notes || null,
    })
    .returning();

  await db.insert(enquiryLogs).values({
    schoolId,
    enquiryId: created.id,
    userId: auth.session.userId,
    action: "created",
    remark: `Lead created via ${data.source} for ${data.classApplyingFor}`,
  });

  return NextResponse.json(created, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireSchoolAuth(["school_admin", "counselor", "clerk"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = patchLeadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  const schoolId = auth.session.schoolId!;
  const { id, stageId, nextFollowUpAt, remark } = parsed.data;

  const [existing] = await db
    .select()
    .from(admissionEnquiries)
    .where(and(eq(admissionEnquiries.id, id), eq(admissionEnquiries.schoolId, schoolId)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
  }

  let nextStageName: string | null = null;
  if (stageId) {
    const [targetStage] = await db
      .select({ id: crmStages.id, name: crmStages.name })
      .from(crmStages)
      .where(and(eq(crmStages.id, stageId), eq(crmStages.schoolId, schoolId)))
      .limit(1);

    if (!targetStage) {
      return NextResponse.json(
        { error: "Invalid pipeline stage for this school" },
        { status: 400 }
      );
    }
    nextStageName = targetStage.name;
  }

  const updates: Partial<typeof admissionEnquiries.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (stageId !== undefined) updates.stageId = stageId;
  if (nextFollowUpAt !== undefined) {
    if (nextFollowUpAt === null || nextFollowUpAt === "") {
      updates.nextFollowUpAt = null;
    } else {
      const parsedDate = new Date(nextFollowUpAt);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: "Invalid follow-up date" }, { status: 400 });
      }
      updates.nextFollowUpAt = parsedDate;
    }
  }

  const [updated] = await db
    .update(admissionEnquiries)
    .set(updates)
    .where(and(eq(admissionEnquiries.id, id), eq(admissionEnquiries.schoolId, schoolId)))
    .returning();

  const logParts: string[] = [];
  if (nextStageName && stageId !== existing.stageId) {
    logParts.push(`Stage -> ${nextStageName}`);
  }
  if (nextFollowUpAt !== undefined) {
    logParts.push(
      updated.nextFollowUpAt
        ? `Follow-up set for ${updated.nextFollowUpAt.toLocaleDateString("en-GB")}`
        : "Follow-up cleared"
    );
  }
  if (remark) {
    logParts.push(remark);
  }

  if (logParts.length > 0) {
    await db.insert(enquiryLogs).values({
      schoolId,
      enquiryId: updated.id,
      userId: auth.session.userId,
      action: nextStageName ? "stage_change" : "follow_up",
      remark: logParts.join(" • "),
    });
  }

  return NextResponse.json(updated);
}