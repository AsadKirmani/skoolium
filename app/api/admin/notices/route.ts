import { NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/db";
import { notices } from "@/db/schema";
import { requireSchoolAuth } from "@/lib/auth";
import {
  createNoticeSchema,
  toggleNoticePublishSchema,
  deleteByIdSchema,
} from "@/lib/validators";

export async function GET() {
  const auth = await requireSchoolAuth(["school_admin", "clerk", "counselor"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rows = await db
    .select()
    .from(notices)
    .where(eq(notices.schoolId, auth.session.schoolId!))
    .orderBy(desc(notices.createdAt));

  return NextResponse.json({ notices: rows });
}

export async function POST(req: Request) {
  const auth = await requireSchoolAuth(["school_admin", "clerk"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = createNoticeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid notice data" },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(notices)
    .values({
      schoolId: auth.session.schoolId!,
      title: parsed.data.title,
      category: parsed.data.category,
      noticeDate: parsed.data.noticeDate,
      attachmentUrl: parsed.data.attachmentUrl ? parsed.data.attachmentUrl : null,
      isPublished: parsed.data.isPublished,
    })
    .returning();

  return NextResponse.json(created, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireSchoolAuth(["school_admin", "clerk"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = toggleNoticePublishSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(notices)
    .set({ isPublished: parsed.data.isPublished })
    .where(
      and(
        eq(notices.id, parsed.data.id),
        eq(notices.schoolId, auth.session.schoolId!)
      )
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Notice not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = deleteByIdSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notice ID" }, { status: 400 });
  }

  await db
    .delete(notices)
    .where(and(eq(notices.id, parsed.data.id), eq(notices.schoolId, auth.session.schoolId!)));

  return NextResponse.json({ ok: true });
}