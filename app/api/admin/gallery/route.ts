import { NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/db";
import { galleryItems } from "@/db/schema";
import { requireSchoolAuth } from "@/lib/auth";
import { createGalleryItemSchema, deleteByIdSchema } from "@/lib/validators";

export async function GET() {
  const auth = await requireSchoolAuth(["school_admin", "clerk", "counselor"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const items = await db
    .select()
    .from(galleryItems)
    .where(eq(galleryItems.schoolId, auth.session.schoolId!))
    .orderBy(desc(galleryItems.createdAt));

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const auth = await requireSchoolAuth(["school_admin", "clerk"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = createGalleryItemSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid gallery item" },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(galleryItems)
    .values({
      schoolId: auth.session.schoolId!,
      title: parsed.data.title,
      category: parsed.data.category,
      eventDate: parsed.data.eventDate,
      imageUrl: parsed.data.imageUrl,
    })
    .returning();

  return NextResponse.json(created, { status: 201 });
}

export async function DELETE(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = deleteByIdSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid gallery item ID" }, { status: 400 });
  }

  await db
    .delete(galleryItems)
    .where(
      and(eq(galleryItems.id, parsed.data.id), eq(galleryItems.schoolId, auth.session.schoolId!))
    );

  return NextResponse.json({ ok: true });
}