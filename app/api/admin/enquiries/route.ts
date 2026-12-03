import { NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/db";
import { admissionEnquiries, crmStages } from "@/db/schema";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [leads, stages] = await Promise.all([
    db
      .select()
      .from(admissionEnquiries)
      .where(eq(admissionEnquiries.schoolId, session.schoolId))
      .orderBy(desc(admissionEnquiries.createdAt)),
    db
      .select()
      .from(crmStages)
      .where(eq(crmStages.schoolId, session.schoolId)),
  ]);

  return NextResponse.json({ leads, stages });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const [firstStage] = await db
    .select()
    .from(crmStages)
    .where(and(eq(crmStages.schoolId, session.schoolId), eq(crmStages.position, 1)))
    .limit(1);

  const [created] = await db
    .insert(admissionEnquiries)
    .values({
      schoolId: session.schoolId,
      stageId: body.stageId || firstStage?.id || null,
      assignedTo: session.userId,
      studentName: body.studentName,
      parentName: body.parentName,
      phone: body.phone,
      classApplyingFor: body.classApplyingFor,
      source: body.source || "walk_in",
      notes: body.notes || null,
    })
    .returning();

  return NextResponse.json(created, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, stageId } = await req.json();

  const [updated] = await db
    .update(admissionEnquiries)
    .set({ stageId, updatedAt: new Date() })
    .where(
      and(
        eq(admissionEnquiries.id, id),
        eq(admissionEnquiries.schoolId, session.schoolId) // Prevents cross-tenant tampering
      )
    )
    .returning();

  return NextResponse.json(updated);
}