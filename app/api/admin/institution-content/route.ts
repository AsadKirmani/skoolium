import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { cleanupPublicAsset } from "@/lib/storage";
import { validateInstitutionContentForType } from "@/lib/validators";
import { controlDb } from "@/lib/prisma/resolver";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
type JsonObject = { [key: string]: JsonValue };

const CAMPUS_PDF_FIELDS = [
  "holidayCalendarUrl",
  "academicCalendarUrl",
  "examScheduleUrl",
  "handbookUrl",
  "prospectusUrl",
] as const;

function asJsonObject(raw: unknown): JsonObject {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as JsonObject;
  }
  return {};
}

function stripUndefined(obj: JsonObject): JsonObject {
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => value !== undefined),
  ) as JsonObject;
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
    permission: "cms.content.view",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.school) {
    return jsonError("School scope missing", 403);
  }

  const { schoolType } = auth.school;

  const school = await controlDb.orm.public.Schools.select("institutionContent")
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
    permission: "cms.content.write",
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

  const school = await controlDb.orm.public.Schools.select("institutionContent")
    .where({ id: schoolId })
    .first();

  if (!school) {
    return jsonError("School not found", 404);
  }

  const existingContent = asJsonObject(school.institutionContent);
  const existingCategoryData = asJsonObject(existingContent[schoolType]);

  const nextCategoryData: JsonObject = {
    ...existingCategoryData,
    ...stripUndefined(asJsonObject(validated.categoryData)),
  };

  const nextInstitutionContent: JsonObject = {
    ...existingContent,
    [schoolType]: nextCategoryData,
  };

  await controlDb.orm.public.Schools.where({ id: schoolId }).update({
    institutionContent: nextInstitutionContent,
  });

  // Truly best-effort cleanup of replaced/removed campus PDFs in R2
  const cleanupResults = await Promise.allSettled(
    CAMPUS_PDF_FIELDS.map(async (field) => {
      const prevUrl =
        typeof existingCategoryData[field] === "string"
          ? existingCategoryData[field].trim()
          : "";
      const nextUrl =
        typeof nextCategoryData[field] === "string"
          ? nextCategoryData[field].trim()
          : "";

      if (prevUrl && prevUrl !== nextUrl) {
        await cleanupPublicAsset(schoolId, prevUrl, "campus");
      }
    }),
  );

  for (const res of cleanupResults) {
    if (res.status === "rejected") {
      console.error("Failed to cleanup campus PDF:", res.reason);
    }
  }

  return jsonOk({
    schoolType,
    institutionContent: buildScopedContent(nextInstitutionContent, schoolType),
  });
}
