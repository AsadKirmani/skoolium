import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
} from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { cleanupPublicAsset } from "@/lib/storage";
import {
  createAchievementSchema,
  updateAchievementSchema,
} from "@/lib/validators";

export async function GET() {
  const auth = await requireAdmin({
    permission: "cms.content.view",
    module: "achievements",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const items = await auth.tenantDb.orm.public.Achievements.orderBy([
    (a) => a.displayOrder.asc(),
    (a) => a.createdAt.desc(),
  ]).all();

  return jsonOk({ achievements: items });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
    module: "achievements",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = createAchievementSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input", 400);
  }

  const created = await auth.tenantDb.orm.public.Achievements.create({
    groupLabel: parsed.data.groupLabel,
    session: parsed.data.session,
    studentName: parsed.data.studentName,
    scoreOrTitle: parsed.data.scoreOrTitle,
    rankBadge: parsed.data.rankBadge ? parsed.data.rankBadge : null,
    imageUrl: parsed.data.imageUrl ? parsed.data.imageUrl : null,
    displayOrder: parsed.data.displayOrder,
    isPublished: parsed.data.isPublished,
  });

  return jsonOk({ achievement: created }, 201);
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
    module: "achievements",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = updateAchievementSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input", 400);
  }

  const {
    id,
    groupLabel,
    session,
    studentName,
    scoreOrTitle,
    rankBadge,
    imageUrl,
    displayOrder,
    isPublished,
  } = parsed.data;
  const schoolId = auth.session.schoolId;

  const existing = await auth.tenantDb.orm.public.Achievements.select(
    "id",
    "imageUrl",
  )
    .where({ id })
    .first();

  if (!existing) {
    return jsonError("Achievement not found", 404);
  }

  const updates: {
    groupLabel?: string;
    session?: string;
    studentName?: string;
    scoreOrTitle?: string;
    rankBadge?: string | null;
    imageUrl?: string | null;
    displayOrder?: number;
    isPublished?: boolean;
  } = {};

  if (groupLabel !== undefined) updates.groupLabel = groupLabel;
  if (session !== undefined) updates.session = session;
  if (studentName !== undefined) updates.studentName = studentName;
  if (scoreOrTitle !== undefined) updates.scoreOrTitle = scoreOrTitle;
  if (rankBadge !== undefined) updates.rankBadge = rankBadge ? rankBadge : null;
  if (imageUrl !== undefined) updates.imageUrl = imageUrl ? imageUrl : null;
  if (displayOrder !== undefined) updates.displayOrder = displayOrder;
  if (isPublished !== undefined) updates.isPublished = isPublished;

  const updated = await auth.tenantDb.orm.public.Achievements.where({
    id,
  }).update(updates);

  if (!updated) {
    return jsonError("Achievement not found", 404);
  }

  const nextImageUrl =
    imageUrl !== undefined ? updates.imageUrl : existing.imageUrl;
  if (
    imageUrl !== undefined &&
    existing.imageUrl &&
    existing.imageUrl !== nextImageUrl
  ) {
    await cleanupPublicAsset(schoolId, existing.imageUrl, "achievement");
  }

  return jsonOk({ achievement: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.delete",
    module: "achievements",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const parsedId = await parseDeleteId(req, "achievement ID");
  if (!parsedId.ok) return parsedId.response;

  const schoolId = auth.session.schoolId;

  const existing = await auth.tenantDb.orm.public.Achievements.select(
    "id",
    "imageUrl",
  )
    .where({ id: parsedId.id })
    .first();

  if (!existing) {
    return jsonError("Achievement not found", 404);
  }

  await auth.tenantDb.orm.public.Achievements.where({
    id: existing.id,
  }).delete();

  if (existing.imageUrl) {
    await cleanupPublicAsset(schoolId, existing.imageUrl, "achievement");
  }

  return jsonOk({ ok: true });
}
