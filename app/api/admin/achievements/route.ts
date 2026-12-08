import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const safeUrlSchema = z
  .string()
  .trim()
  .max(500, "Image URL is too long")
  .refine(
    (val) => {
      if (val === "") return true;
      if (val.startsWith("/")) return !val.startsWith("//");
      try {
        return new URL(val).protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Image URL must start with https:// or /" },
  )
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
  imageUrl: safeUrlSchema.optional().nullable(),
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

  const items = await db.orm.public.Achievements.where({
    schoolId: auth.session.schoolId!,
  })
    .orderBy([(a) => a.displayOrder.asc(), (a) => a.createdAt.desc()])
    .all();

  return NextResponse.json(
    { achievements: items },
    { headers: NO_STORE_HEADERS },
  );
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "achievements",
  });
  if (!auth.ok) return auth.response;

  const parsed = createAchievementSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const created = await db.orm.public.Achievements.create({
    schoolId: auth.session.schoolId!,
    groupLabel: parsed.data.groupLabel,
    session: parsed.data.session,
    studentName: parsed.data.studentName,
    scoreOrTitle: parsed.data.scoreOrTitle,
    rankBadge: parsed.data.rankBadge ?? null,
    imageUrl: parsed.data.imageUrl ?? null,
    displayOrder: parsed.data.displayOrder,
    isPublished: parsed.data.isPublished,
  });

  return NextResponse.json(
    { achievement: created },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "achievements",
  });
  if (!auth.ok) return auth.response;

  const parsed = updateAchievementSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { id, ...updates } = parsed.data;
  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No fields to update" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const updated = await db.orm.public.Achievements.where({
    id,
    schoolId: auth.session.schoolId!,
  }).update(updates);

  if (!updated) {
    return NextResponse.json(
      { error: "Achievement not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { achievement: updated },
    { headers: NO_STORE_HEADERS },
  );
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "achievements",
  });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json(
      { error: "Valid achievement ID is required" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const deleted = await db.orm.public.Achievements.where({
    id,
    schoolId: auth.session.schoolId!,
  }).delete();

  if (!deleted) {
    return NextResponse.json(
      { error: "Achievement not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
}