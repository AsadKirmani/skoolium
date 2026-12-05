import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { requireSchoolAuth } from "@/lib/auth";
import { createFacultySchema, updateFacultySchema } from "@/lib/validators";

export async function GET() {
  const auth = await requireSchoolAuth(["school_admin", "clerk"], "faculty");
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const items = await db.orm.public.Faculty
    .where({ schoolId: auth.session.schoolId! })
    .orderBy([(f) => f.displayOrder.asc(), (f) => f.createdAt.desc()])
    .all();

  return NextResponse.json({ faculty: items });
}

export async function POST(req: Request) {
  const auth = await requireSchoolAuth(["school_admin", "clerk"], "faculty");
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = createFacultySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid faculty data" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const created = await db.orm.public.Faculty.create({
    schoolId: auth.session.schoolId!,
    name: d.name,
    designation: d.designation,
    department: d.department || null,
    qualification: d.qualification || null,
    experience: d.experience || null,
    photoUrl: d.photoUrl || null,
    bio: d.bio || null,
    displayOrder: d.displayOrder,
    isPublished: d.isPublished,
  });

  return NextResponse.json({ member: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"], "faculty");
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = updateFacultySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  const { id, ...updates } = parsed.data;
  const updated = await db.orm.public.Faculty
    .where({ id, schoolId: auth.session.schoolId! })
    .update(updates);

  if (!updated) {
    return NextResponse.json({ error: "Faculty member not found" }, { status: 404 });
  }

  return NextResponse.json({ member: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"], "faculty");
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Valid faculty ID is required" }, { status: 400 });
  }

  const deleted = await db.orm.public.Faculty
    .where({ id, schoolId: auth.session.schoolId! })
    .delete();

  if (!deleted) {
    return NextResponse.json({ error: "Faculty member not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}