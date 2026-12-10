import { db } from "@/prisma/db";
import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
} from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import {
  createNoticeSchema,
  toggleNoticePublishSchema,
} from "@/lib/validators";

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const rows = await db.orm.public.Notices.where({
    schoolId: auth.session.schoolId,
  })
    .orderBy((n) => n.createdAt.desc())
    .all();

  return jsonOk({ notices: rows });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = createNoticeSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid notice data",
      400,
    );
  }

  const created = await db.orm.public.Notices.create({
    schoolId: auth.session.schoolId,
    title: parsed.data.title,
    category: parsed.data.category,
    noticeDate: parsed.data.noticeDate,
    attachmentUrl: parsed.data.attachmentUrl ? parsed.data.attachmentUrl : null,
    isPublished: parsed.data.isPublished,
  });

  return jsonOk(created, 201);
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = toggleNoticePublishSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid update payload",
      400,
    );
  }

  const updated = await db.orm.public.Notices.where({
    id: parsed.data.id,
    schoolId: auth.session.schoolId,
  }).update({ isPublished: parsed.data.isPublished });

  if (!updated) {
    return jsonError("Notice not found", 404);
  }

  return jsonOk(updated);
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const parsedId = await parseDeleteId(req, "notice ID");
  if (!parsedId.ok) return parsedId.response;

  const deleted = await db.orm.public.Notices.where({
    id: parsedId.id,
    schoolId: auth.session.schoolId,
  }).delete();

  if (!deleted) {
    return jsonError("Notice not found", 404);
  }

  return jsonOk({ ok: true });
}