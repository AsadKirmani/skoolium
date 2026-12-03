import { NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/db";
import { notices } from "@/db/schema";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select()
    .from(notices)
    .where(eq(notices.schoolId, session.schoolId))
    .orderBy(desc(notices.createdAt));

  return NextResponse.json({ notices: rows });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  if (!body.title?.trim() || !body.noticeDate?.trim()) {
    return NextResponse.json(
      { error: "Title and notice date are required" },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(notices)
    .values({
      schoolId: session.schoolId,
      title: body.title.trim(),
      category: body.category?.trim() || "General",
      noticeDate: body.noticeDate.trim(),
      attachmentUrl: body.attachmentUrl?.trim() || null,
      isPublished: body.isPublished ?? true,
    })
    .returning();

  return NextResponse.json(created, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, isPublished } = await req.json();
  if (!id || typeof isPublished !== "boolean") {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const [updated] = await db
    .update(notices)
    .set({ isPublished })
    .where(and(eq(notices.id, id), eq(notices.schoolId, session.schoolId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Notice not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(req: Request) {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await req.json();
  if (!id) {
    return NextResponse.json({ error: "Notice ID required" }, { status: 400 });
  }

  await db
    .delete(notices)
    .where(and(eq(notices.id, id), eq(notices.schoolId, session.schoolId)));

  return NextResponse.json({ ok: true });
}