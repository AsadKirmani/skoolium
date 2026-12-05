import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { requireSchoolAuth } from "@/lib/auth";
import { createProgramSchema, updateProgramSchema } from "@/lib/validators";

export async function GET() {
  const auth = await requireSchoolAuth(["school_admin", "clerk"], "programs");
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const items = await db.orm.public.Programs
    .where({ schoolId: auth.session.schoolId! })
    .orderBy([(p) => p.displayOrder.asc(), (p) => p.createdAt.desc()])
    .all();

  return NextResponse.json({ programs: items });
}

export async function POST(req: Request) {
  const auth = await requireSchoolAuth(["school_admin", "clerk"], "programs");
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = createProgramSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid program data" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const created = await db.orm.public.Programs.create({
    schoolId: auth.session.schoolId!,
    category: d.category,
    title: d.title,
    eligibility: d.eligibility || null,
    durationOrAge: d.durationOrAge || null,
    feeSummary: d.feeSummary || null,
    intake: d.intake || null,
    description: d.description || null,
    syllabusUrl: d.syllabusUrl || null,
    displayOrder: d.displayOrder,
    isPublished: d.isPublished,
  });

  return NextResponse.json({ program: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"], "programs");
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = updateProgramSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  const { id, ...updates } = parsed.data;
  const updated = await db.orm.public.Programs
    .where({ id, schoolId: auth.session.schoolId! })
    .update(updates);

  if (!updated) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }

  return NextResponse.json({ program: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"], "programs");
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Valid program ID is required" }, { status: 400 });
  }

  const deleted = await db.orm.public.Programs
    .where({ id, schoolId: auth.session.schoolId! })
    .delete();

  if (!deleted) {
    return NextResponse.json({ error: "Program not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}