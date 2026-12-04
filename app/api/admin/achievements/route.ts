import { NextResponse } from "next/server";
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { achievements } from "@/db/schema";
import { requireSchoolAuth } from "@/lib/auth";

const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || val.startsWith("https://") || val.startsWith("/"),
    "Image URL must start with https:// or /"
  )
  .transform((val) => (val === "" ? null : val));

const createAchievementSchema = z
  .object({
    groupLabel: z.string().trim().min(2, "Group label is required").max(80),
    session: z.string().trim().min(4, "Session is required").max(20),
    studentName: z.string().trim().min(2, "Student name is required").max(100),
    scoreOrTitle: z.string().trim().min(2, "Score or title is required").max(160),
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
  const auth = await requireSchoolAuth(["school_admin", "clerk"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const items = await db
    .select()
    .from(achievements)
    .where(eq(achievements.schoolId, auth.session.schoolId!))
    .orderBy(asc(achievements.displayOrder), desc(achievements.createdAt));

  return NextResponse.json({ achievements: items });
}

export async function POST(req: Request) {
  const auth = await requireSchoolAuth(["school_admin", "clerk"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = createAchievementSchema.safeParse(
    await req.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(achievements)
    .values({
      schoolId: auth.session.schoolId!,
      groupLabel: parsed.data.groupLabel,
      session: parsed.data.session,
      studentName: parsed.data.studentName,
      scoreOrTitle: parsed.data.scoreOrTitle,
      rankBadge: parsed.data.rankBadge || null,
      imageUrl: parsed.data.imageUrl ?? null,
      displayOrder: parsed.data.displayOrder,
    })
    .returning();

  return NextResponse.json({ achievement: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = updateAchievementSchema.safeParse(
    await req.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const { id, ...updates } = parsed.data;
  const [updated] = await db
    .update(achievements)
    .set(updates)
    .where(
      and(
        eq(achievements.id, id),
        eq(achievements.schoolId, auth.session.schoolId!)
      )
    )
    .returning();

  if (!updated) {
    return NextResponse.json(
      { error: "Achievement not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({ achievement: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json(
      { error: "Valid achievement ID is required" },
      { status: 400 }
    );
  }

  const [deleted] = await db
    .delete(achievements)
    .where(
      and(
        eq(achievements.id, id),
        eq(achievements.schoolId, auth.session.schoolId!)
      )
    )
    .returning({ id: achievements.id });

  if (!deleted) {
    return NextResponse.json(
      { error: "Achievement not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}