import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireSchoolAuth } from "@/lib/auth";
import {
  createGalleryItemSchema,
  toggleGalleryPublishSchema,
  deleteByIdSchema,
} from "@/lib/validators";

export async function GET() {
  const auth = await requireSchoolAuth(["school_admin"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const items = await db.orm.public.GalleryItems
    .where({ schoolId: auth.session.schoolId! })
    .orderBy((g) => g.createdAt.desc())
    .all();

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = createGalleryItemSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid gallery item" },
      { status: 400 },
    );
  }

  const created = await db.orm.public.GalleryItems.create({
    schoolId: auth.session.schoolId!,
    title: parsed.data.title,
    category: parsed.data.category,
    eventDate: parsed.data.eventDate,
    imageUrl: parsed.data.imageUrl,
    isPublished: parsed.data.isPublished,
  });

  return NextResponse.json(created, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = toggleGalleryPublishSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 },
    );
  }

  const updated = await db.orm.public.GalleryItems
    .where({
      id: parsed.data.id,
      schoolId: auth.session.schoolId!,
    })
    .update({ isPublished: parsed.data.isPublished });

  if (!updated) {
    return NextResponse.json(
      { error: "Gallery item not found" },
      { status: 404 },
    );
  }

  return NextResponse.json({ item: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = deleteByIdSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid gallery item ID" },
      { status: 400 },
    );
  }

  await db.orm.public.GalleryItems
    .where({
      id: parsed.data.id,
      schoolId: auth.session.schoolId!,
    })
    .delete();

  return NextResponse.json({ ok: true });
}