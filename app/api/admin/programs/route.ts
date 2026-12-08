import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { createProgramSchema, updateProgramSchema } from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const NULLABLE_TEXT_FIELDS = [
  "eligibility",
  "durationOrAge",
  "feeSummary",
  "intake",
  "description",
  "syllabusUrl",
] as const;

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const items = await db.orm.public.Programs.where({
    schoolId: auth.session.schoolId!,
  })
    .orderBy([(p) => p.displayOrder.asc(), (p) => p.createdAt.desc()])
    .all();

  return NextResponse.json({ programs: items }, { headers: NO_STORE_HEADERS });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const parsed = createProgramSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid program data" },
      { status: 400, headers: NO_STORE_HEADERS },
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

  return NextResponse.json(
    { program: created },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = updateProgramSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const rawObj =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const { id, ...updates } = parsed.data;

  // Prevent Zod defaults on createProgramSchema from overwriting omitted fields
  if (!("category" in rawObj)) {
    delete updates.category;
  }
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

  const updated = await db.orm.public.Programs.where({
    id,
    schoolId: auth.session.schoolId!,
  }).update(updates);

  if (!updated) {
    return NextResponse.json(
      { error: "Program not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json({ program: updated }, { headers: NO_STORE_HEADERS });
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
      { error: "Valid program ID is required" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const deleted = await db.orm.public.Programs.where({
    id,
    schoolId: auth.session.schoolId!,
  }).delete();

  if (!deleted) {
    return NextResponse.json(
      { error: "Program not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
}