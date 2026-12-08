import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { validateInstitutionContentForType } from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const schoolType = auth.school!.schoolType;

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school) {
    return NextResponse.json(
      { error: "School not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const rawContent =
    school.institutionContent && typeof school.institutionContent === "object"
      ? (school.institutionContent as Record<string, unknown>)
      : {};

  // Return only shared `about` + the active `schoolType` namespace
  const scopedContent: Record<string, unknown> = {
    [schoolType]: rawContent[schoolType] ?? {},
  };
  if (rawContent.about !== undefined) {
    scopedContent.about = rawContent.about;
  }

  return NextResponse.json(
    {
      schoolType,
      institutionContent: scopedContent,
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  const schoolType = auth.school!.schoolType;
  const schoolId = auth.session.schoolId!;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const validated = validateInstitutionContentForType(schoolType, body);
  if (!validated.success) {
    return NextResponse.json(
      { error: validated.message },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: schoolId })
    .first();

  if (!school) {
    return NextResponse.json(
      { error: "School not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const existingContent =
    school.institutionContent && typeof school.institutionContent === "object"
      ? (school.institutionContent as Record<string, unknown>)
      : {};

  const existingCategoryData =
    existingContent[schoolType] &&
    typeof existingContent[schoolType] === "object"
      ? (existingContent[schoolType] as Record<string, unknown>)
      : {};

  const nextCategoryData = {
    ...existingCategoryData,
    ...validated.categoryData,
  };

  // Preserve `about`, `mapEmbedUrl`, and any other namespaces while updating `[schoolType]`
  const nextInstitutionContent: Record<string, unknown> = {
    ...existingContent,
    [schoolType]: nextCategoryData,
  };

  await db.orm.public.Schools.where({ id: schoolId }).update({
    //institutionContent: nextInstitutionContent,
  });

  const scopedResponse: Record<string, unknown> = {
    [schoolType]: nextCategoryData,
  };
  if (nextInstitutionContent.about !== undefined) {
    scopedResponse.about = nextInstitutionContent.about;
  }

  return NextResponse.json(
    {
      schoolType,
      institutionContent: scopedResponse,
    },
    { headers: NO_STORE_HEADERS },
  );
}