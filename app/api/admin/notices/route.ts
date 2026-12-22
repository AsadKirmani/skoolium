import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
} from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { createNoticeSchema, updateNoticeSchema } from "@/lib/validators";

export async function GET() {
  const auth = await requireAdmin({
    permission: "cms.content.view",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const rows = await auth.tenantDb.orm.public.Notices.orderBy((n) =>
    n.createdAt.desc(),
  ).all();

  return jsonOk({ notices: rows });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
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

  const created = await auth.tenantDb.orm.public.Notices.create({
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
    permission: "cms.content.write",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = updateNoticeSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid update payload",
      400,
    );
  }

  const rawObj =
    body.data && typeof body.data === "object"
      ? (body.data as Record<string, unknown>)
      : {};

  const { id, title, category, noticeDate, attachmentUrl, isPublished } =
    parsed.data;

  const updates: {
    title?: string;
    category?: string;
    noticeDate?: string;
    attachmentUrl?: string | null;
    isPublished?: boolean;
  } = {};

  if (title !== undefined) updates.title = title;
  if (category !== undefined) updates.category = category;
  if (noticeDate !== undefined) updates.noticeDate = noticeDate;
  if ("attachmentUrl" in rawObj) {
    updates.attachmentUrl = attachmentUrl ? attachmentUrl : null;
  }
  if (isPublished !== undefined) updates.isPublished = isPublished;

  if (Object.keys(updates).length === 0) {
    return jsonError("Provide at least one field to update", 400);
  }

  const updated = await auth.tenantDb.orm.public.Notices.where({
    id,
  }).update(updates);

  if (!updated) {
    return jsonError("Notice not found", 404);
  }

  return jsonOk(updated);
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.delete",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const parsedId = await parseDeleteId(req, "notice ID");
  if (!parsedId.ok) return parsedId.response;

  const deleted = await auth.tenantDb.orm.public.Notices.where({
    id: parsedId.id,
  }).delete();

  if (!deleted) {
    return jsonError("Notice not found", 404);
  }

  return jsonOk({ ok: true });
}
