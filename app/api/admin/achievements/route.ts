import { z } from "zod";
import { db } from "@/prisma/db";
import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
  safeAssetUrlSchema,
} from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";

const optionalAssetUrlSchema = z
  .union([z.literal(""), safeAssetUrlSchema])
  .transform((val) => (val === "" ? null : val));

const achievementBaseSchema = z.object({
  groupLabel: z.string().trim().min(2, "Group label is required").max(80),
  session: z.string().trim().min(4, "Session is required").max(20),
  studentName: z.string().trim().min(2, "Student name is required").max(100),
  scoreOrTitle: z.string().trim().min(2, "Score or title is required").max(160),
  rankBadge: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  imageUrl: optionalAssetUrlSchema.optional().nullable(),
  displayOrder: z.coerce.number().int().min(0).max(999),
  isPublished: z.boolean(),
});

const createAchievementSchema = achievementBaseSchema
  .extend({
    displayOrder: z.coerce.number().int().min(0).max(999).default(0),
    isPublished: z.boolean().default(false),
  })
  .strict();

const updateAchievementSchema = achievementBaseSchema
  .partial()
  .extend({
    id: z.string().uuid("Invalid achievement ID"),
  })
  .strict();

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "achievements",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const items = await db.orm.public.Achievements.where({
    schoolId: auth.session.schoolId,
  })
    .orderBy([(a) => a.displayOrder.asc(), (a) => a.createdAt.desc()])
    .all();

  return jsonOk({ achievements: items });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "achievements",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = createAchievementSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input", 400);
  }

  const created = await db.orm.public.Achievements.create({
    schoolId: auth.session.schoolId,
    groupLabel: parsed.data.groupLabel,
    session: parsed.data.session,
    studentName: parsed.data.studentName,
    scoreOrTitle: parsed.data.scoreOrTitle,
    rankBadge: parsed.data.rankBadge ?? null,
    imageUrl: parsed.data.imageUrl ?? null,
    displayOrder: parsed.data.displayOrder,
    isPublished: parsed.data.isPublished,
  });

  return jsonOk({ achievement: created }, 201);
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "achievements",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = updateAchievementSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input", 400);
  }

  const { id, ...updates } = parsed.data;
  if (Object.keys(updates).length === 0) {
    return jsonError("No fields to update", 400);
  }

  const updated = await db.orm.public.Achievements.where({
    id,
    schoolId: auth.session.schoolId,
  }).update(updates);

  if (!updated) {
    return jsonError("Achievement not found", 404);
  }

  return jsonOk({ achievement: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "achievements",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const parsedId = await parseDeleteId(req, "achievement ID");
  if (!parsedId.ok) return parsedId.response;

  const deleted = await db.orm.public.Achievements.where({
    id: parsedId.id,
    schoolId: auth.session.schoolId,
  }).delete();

  if (!deleted) {
    return jsonError("Achievement not found", 404);
  }

  return jsonOk({ ok: true });
}