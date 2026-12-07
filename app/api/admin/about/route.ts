import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireSchoolAuth } from "@/lib/auth";
import { updateAboutSchema } from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";

export async function GET() {
  const auth = await requireAdmin({ roles: ["school_admin", "cms_manager"] });
  if (!auth.ok) return auth.response;

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const content = (school.institutionContent ?? {}) as Record<string, unknown>;

  return NextResponse.json({
    about: content.about ?? {},
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin({ roles: ["school_admin", "cms_manager"] });
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 },
    );
  }

  const parsed = updateAboutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 },
    );
  }

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const existingContent = (school.institutionContent ?? {}) as Record<
    string,
    unknown
  >;

  await db.orm.public.Schools.where({ id: auth.session.schoolId! }).update({
    institutionContent: {
      ...existingContent,
      about: parsed.data.about,
    },
  });

  return NextResponse.json({ ok: true });
}
