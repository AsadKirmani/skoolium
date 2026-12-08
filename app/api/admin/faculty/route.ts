import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { createFacultySchema, updateFacultySchema } from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const NULLABLE_TEXT_FIELDS = [
  "department",
  "qualification",
  "experience",
  "photoUrl",
  "bio",
] as const;

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const items = await db.orm.public.Faculty.where({
    schoolId: auth.session.schoolId!,
  })
    .orderBy([(f) => f.displayOrder.asc(), (f) => f.createdAt.desc()])
    .all();

  return NextResponse.json({ faculty: items }, { headers: NO_STORE_HEADERS });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const parsed = createFacultySchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid faculty data" },
      { status: 400, headers: NO_STORE_HEADERS },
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

  return NextResponse.json(
    { member: created },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = updateFacultySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const rawObj =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const { id, ...updates } = parsed.data;

  // Prevent Zod defaults on createFacultySchema from overwriting omitted fields
  if (!("displayOrder" in rawObj)) {
    delete updates.displayOrder;
  }
  if (!("isPublished" in rawObj)) {
    delete updates.isPublished;
  }

  for (const field of NULLABLE_TEXT_FIELDS) {
    if (updates[field] !== undefined) {
      updates[field] = updates[field] || null;
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No fields to update" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const updated = await db.orm.public.Faculty.where({
    id,
    schoolId: auth.session.schoolId!,
  }).update(updates);

  if (!updated) {
    return NextResponse.json(
      { error: "Faculty member not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json({ member: updated }, { headers: NO_STORE_HEADERS });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json(
      { error: "Valid faculty ID is required" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const deleted = await db.orm.public.Faculty.where({
    id,
    schoolId: auth.session.schoolId!,
  }).delete();

  if (!deleted) {
    return NextResponse.json(
      { error: "Faculty member not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
}