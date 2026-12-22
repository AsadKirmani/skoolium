import { NextRequest } from "next/server";
import { updateAboutSchema } from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";
import { cleanupPublicAsset } from "@/lib/storage";
import { controlDb } from "@/lib/prisma/resolver";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
type JsonObject = { [key: string]: JsonValue };

function asJsonObject(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

function stripUndefined(obj: Record<string, unknown>): JsonObject {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined),
  ) as JsonObject;
}

export async function GET() {
  const auth = await requireAdmin({ permission: "cms.content.view" });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) return jsonError("School context missing", 403);

  const school = await controlDb.orm.public.Schools.select("institutionContent")
    .where({ id: schoolId })
    .first();

  if (!school) return jsonError("School not found", 404);

  const content = asJsonObject(school.institutionContent);
  return jsonOk({ about: asJsonObject(content.about) });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin({ permission: "cms.content.write" });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) return jsonError("School context missing", 403);

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = updateAboutSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input", 400);
  }

  const school = await controlDb.orm.public.Schools.select("institutionContent")
    .where({ id: schoolId })
    .first();

  if (!school) return jsonError("School not found", 404);

  const existingContent = asJsonObject(school.institutionContent);
  const existingAbout = asJsonObject(existingContent.about);

  const nextAbout: JsonObject = {
    ...existingAbout,
    ...stripUndefined(parsed.data.about),
  };

  const nextInstitutionContent: JsonObject = {
    ...existingContent,
    about: nextAbout,
  };

  await controlDb.orm.public.Schools.where({ id: schoolId }).update({
    institutionContent: nextInstitutionContent,
  });

  const prevPhoto =
    typeof existingAbout.principalPhotoUrl === "string"
      ? existingAbout.principalPhotoUrl
      : null;
  const nextPhoto =
    typeof nextAbout.principalPhotoUrl === "string"
      ? nextAbout.principalPhotoUrl
      : null;

  if (prevPhoto && prevPhoto !== nextPhoto) {
    try {
      await cleanupPublicAsset(schoolId, prevPhoto, "about");
    } catch (err) {
      console.error("Failed to cleanup replaced principal photo:", err);
    }
  }

  return jsonOk({ ok: true, about: nextAbout });
}
