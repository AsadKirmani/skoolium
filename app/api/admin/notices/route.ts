import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import {
  createNoticeSchema,
  toggleNoticePublishSchema,
  deleteByIdSchema,
} from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const rows = await db.orm.public.Notices.where({
    schoolId: auth.session.schoolId!,
  })
    .orderBy((n) => n.createdAt.desc())
    .all();

  return NextResponse.json({ notices: rows }, { headers: NO_STORE_HEADERS });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const parsed = createNoticeSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid notice data" },
      { status: 400, headers: NO_STORE_HEADERS },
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

  return NextResponse.json(created, {
    status: 201,
    headers: NO_STORE_HEADERS,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const parsed = toggleNoticePublishSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const updated = await db.orm.public.Notices.where({
    id: parsed.data.id,
    schoolId: auth.session.schoolId!,
  }).update({ isPublished: parsed.data.isPublished });

  if (!updated) {
    return NextResponse.json(
      { error: "Notice not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(updated, { headers: NO_STORE_HEADERS });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const queryId = new URL(req.url).searchParams.get("id");
  const candidate =
    body && typeof body === "object" ? body : queryId ? { id: queryId } : null;

  const parsed = deleteByIdSchema.safeParse(candidate);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid notice ID" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const deleted = await db.orm.public.Notices.where({
    id: parsed.data.id,
    schoolId: auth.session.schoolId!,
  }).delete();

  if (!deleted) {
    return NextResponse.json(
      { error: "Notice not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
}