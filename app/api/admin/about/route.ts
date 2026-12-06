import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { updateAboutSchema } from "@/lib/validators";

export async function GET() {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const school = await db.orm.public.Schools.where({
    id: session.schoolId,
  }).first();

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const content = (school.institutionContent ?? {}) as Record<string, unknown>;

  return NextResponse.json({
    about: content.about ?? {},
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = updateAboutSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 },
    );
  }

  const school = await db.orm.public.Schools.where({
    id: session.schoolId,
  }).first();

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const existingContent = (school.institutionContent ?? {}) as Record<
    string,
    unknown
  >;

  await db.orm.public.Schools.where({ id: session.schoolId }).update({
    institutionContent: {
      ...existingContent,
      about: parsed.data.about,
    },
  });

  return NextResponse.json({ ok: true });
}