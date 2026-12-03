import { NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/db";
import { galleryItems } from "@/db/schema";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await db
    .select()
    .from(galleryItems)
    .where(eq(galleryItems.schoolId, session.schoolId))
    .orderBy(desc(galleryItems.createdAt));

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  if (!body.title?.trim() || !body.imageUrl?.trim()) {
    return NextResponse.json(
      { error: "Title and image URL are required" },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(galleryItems)
    .values({
      schoolId: session.schoolId,
      title: body.title.trim(),
      category: body.category?.trim() || "Events",
      eventDate: body.eventDate?.trim() || null,
      imageUrl: body.imageUrl.trim(),
    })
    .returning();

  return NextResponse.json(created, { status: 201 });
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await req.json();
  if (!id) {
    return NextResponse.json({ error: "Gallery item ID required" }, { status: 400 });
  }

  await db
    .delete(galleryItems)
    .where(and(eq(galleryItems.id, id), eq(galleryItems.schoolId, session.schoolId)));

  return NextResponse.json({ ok: true });
}