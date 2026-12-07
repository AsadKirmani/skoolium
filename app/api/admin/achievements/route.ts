import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { requireSchoolAuth } from "@/lib/auth";
import { requireSchoolModuleAuth } from "@/lib/module-guard";
import { requireAdmin } from "@/lib/guards";

const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || val.startsWith("https://") || val.startsWith("/"),
    "Image URL must start with https:// or /",
  )
  .transform((val) => (val === "" ? null : val));

const createAchievementSchema = z
  .object({
    groupLabel: z.string().trim().min(2, "Group label is required").max(80),
    session: z.string().trim().min(4, "Session is required").max(20),
    studentName: z.string().trim().min(2, "Student name is required").max(100),
    scoreOrTitle: z
      .string()
      .trim()
      .min(2, "Score or title is required")
      .max(160),
    rankBadge: z.string().trim().max(40).optional().nullable(),
    imageUrl: safeUrlSchema.optional().nullable(),
    displayOrder: z.coerce.number().int().min(0).max(999).default(0),
  })
  .strict();

const updateAchievementSchema = createAchievementSchema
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

  return NextResponse.json({ achievements: items });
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
      { status: 400 },
    );
  }

  const created = await db.orm.public.Achievements.create({
    schoolId: auth.session.schoolId!,
    groupLabel: parsed.data.groupLabel,
    session: parsed.data.session,
    studentName: parsed.data.studentName,
    scoreOrTitle: parsed.data.scoreOrTitle,
    rankBadge: parsed.data.rankBadge || null,
    imageUrl: parsed.data.imageUrl ?? null,
    displayOrder: parsed.data.displayOrder,
  });

  return NextResponse.json({ achievement: created }, { status: 201 });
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
      { status: 400 },
    );
  }

  const { id, ...updates } = parsed.data;
  const updated = await db.orm.public.Achievements.where({
    id,
    schoolId: auth.session.schoolId!,
  }).update(updates);

  if (!updated) {
    return NextResponse.json(
      { error: "Achievement not found" },
      { status: 404 },
    );
  }

  return NextResponse.json({ achievement: updated });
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
      { status: 400 },
    );
  }

  const deleted = await db.orm.public.Achievements.where({
    id,
    schoolId: auth.session.schoolId!,
  }).delete();

  if (!deleted) {
    return NextResponse.json(
      { error: "Achievement not found" },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true });
}
