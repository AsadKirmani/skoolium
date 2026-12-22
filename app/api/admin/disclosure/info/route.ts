import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { controlDb } from "@/lib/prisma/resolver";
import { disclosureInfoSchema } from "@/lib/validators";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
type JsonObject = { [key: string]: JsonValue };

const DISCLOSURE_SECTIONS = [
  "general",
  "staff",
  "infrastructure",
  "academics",
] as const;

function asJsonObject(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

function mergeSection(
  existing: JsonObject,
  incoming: Record<string, unknown>,
): JsonObject {
  const next: JsonObject = { ...existing };

  for (const [key, val] of Object.entries(incoming)) {
    if (val === undefined) continue;
    if (val === null) {
      delete next[key];
    } else {
      next[key] = val as JsonValue;
    }
  }

  return next;
}

export async function GET() {
  const auth = await requireAdmin({
    permission: "cms.content.view",
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) return jsonError("School scope missing", 403);

  try {
    const school = await controlDb.orm.public.Schools.select("disclosureInfo")
      .where({ id: schoolId })
      .first();

    if (!school) {
      return jsonError("School not found", 404);
    }

    return jsonOk({ info: asJsonObject(school.disclosureInfo) });
  } catch (err) {
    console.error("GET disclosure info error:", err);
    return jsonError("Failed to load disclosure info", 500);
  }
}

export async function PUT(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) return jsonError("School scope missing", 403);

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = disclosureInfoSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input", 400);
  }

  try {
    const current = await controlDb.orm.public.Schools.select("disclosureInfo")
      .where({ id: schoolId })
      .first();

    if (!current) {
      return jsonError("School not found", 404);
    }

    const existingInfo = asJsonObject(current.disclosureInfo);
    const mergedInfo: JsonObject = { ...existingInfo };

    for (const section of DISCLOSURE_SECTIONS) {
      const incomingSection = parsed.data[section];
      if (incomingSection !== undefined) {
        mergedInfo[section] = mergeSection(
          asJsonObject(existingInfo[section]),
          incomingSection as Record<string, unknown>,
        );
      }
    }

    const updated = await controlDb.orm.public.Schools.where({
      id: schoolId,
    }).update({
      disclosureInfo: mergedInfo,
    });

    if (!updated) {
      return jsonError("School not found", 404);
    }

    return jsonOk({ info: asJsonObject(updated.disclosureInfo) });
  } catch (err) {
    console.error("PUT disclosure info error:", err);
    return jsonError("Failed to update disclosure info", 500);
  }
}
