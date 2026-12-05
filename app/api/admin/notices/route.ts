import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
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

  const rows = await db.orm.public.Notices
    .where({ schoolId: auth.session.schoolId! })
    .orderBy((n) => n.createdAt.desc())
    .all();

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

  const created = await db.orm.public.Notices.create({
    schoolId: auth.session.schoolId!,
    title: parsed.data.title,
    category: parsed.data.category,
    noticeDate: parsed.data.noticeDate,
    attachmentUrl: parsed.data.attachmentUrl ? parsed.data.attachmentUrl : null,
    isPublished: parsed.data.isPublished,
  });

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

  const updated = await db.orm.public.Notices
    .where({
      id: parsed.data.id,
      schoolId: auth.session.schoolId!,
    })
    .update({ isPublished: parsed.data.isPublished });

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

  await db.orm.public.Notices
    .where({
      id: parsed.data.id,
      schoolId: auth.session.schoolId!,
    })
    .delete();

  return NextResponse.json({ ok: true });
}