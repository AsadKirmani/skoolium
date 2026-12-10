import { db } from "@/prisma/db";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { validateInstitutionContentForType } from "@/lib/validators";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
type JsonObject = { [key: string]: JsonValue };

function asJsonObject(raw: unknown): JsonObject {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as JsonObject;
  }
  return {};
}

function buildScopedContent(
  rawContent: JsonObject,
  schoolType: string,
): Record<string, unknown> {
  const scoped: Record<string, unknown> = {
    [schoolType]: asJsonObject(rawContent[schoolType]),
  };
  if (rawContent.about !== undefined) {
    scoped.about = rawContent.about;
  }
  return scoped;
}

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.school) {
    return jsonError("School scope missing", 403);
  }

  const { schoolType } = auth.school;

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: auth.session.schoolId })
    .first();

  if (!school) {
    return jsonError("School not found", 404);
  }

  const rawContent = asJsonObject(school.institutionContent);

  return jsonOk({
    schoolType,
    institutionContent: buildScopedContent(rawContent, schoolType),
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.school) {
    return jsonError("School scope missing", 403);
  }

  const schoolId = auth.session.schoolId;
  const { schoolType } = auth.school;

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const validated = validateInstitutionContentForType(schoolType, body.data);
  if (!validated.success) {
    return jsonError(validated.message, 400);
  }

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: schoolId })
    .first();

  if (!school) {
    return jsonError("School not found", 404);
  }

  const existingContent = asJsonObject(school.institutionContent);
  const existingCategoryData = asJsonObject(existingContent[schoolType]);

  const nextCategoryData: JsonObject = {
    ...existingCategoryData,
    ...asJsonObject(validated.categoryData),
  };

  const nextInstitutionContent: JsonObject = {
    ...existingContent,
    [schoolType]: nextCategoryData,
    ...("about" in validated && validated.about !== undefined
      ? { about: validated.about as JsonValue }
      : {}),
  };

  await db.orm.public.Schools.where({ id: schoolId }).update({
    institutionContent: nextInstitutionContent,
  });

  return jsonOk({
    schoolType,
    institutionContent: buildScopedContent(nextInstitutionContent, schoolType),
  });
}
