import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { updateAboutSchema } from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  const auth = await requireAdmin({ roles: ["school_admin", "cms_manager"] });
  if (!auth.ok) return auth.response;

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school) {
    return NextResponse.json(
      { error: "School not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const content = (school.institutionContent ?? {}) as Record<string, unknown>;

  return NextResponse.json(
    { about: content.about ?? {} },
    { headers: NO_STORE_HEADERS },
  );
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
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = updateAboutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school) {
    return NextResponse.json(
      { error: "School not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const existingContent = (school.institutionContent ?? {}) as Record<
    string,
    unknown
  >;
  const existingAbout =
    existingContent.about && typeof existingContent.about === "object"
      ? (existingContent.about as Record<string, unknown>)
      : {};

  const nextAbout = {
    ...existingAbout,
    ...parsed.data.about,
  };

  await db.orm.public.Schools.where({ id: auth.session.schoolId! }).update({
    institutionContent: {
      ...existingContent,
      about: nextAbout,
    },
  });

  return NextResponse.json(
    { ok: true, about: nextAbout },
    { headers: NO_STORE_HEADERS },
  );
}