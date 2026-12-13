import { db } from "@/prisma/db";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { disclosureInfoSchema } from "@/lib/validators";

function asPlainObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) return jsonError("School scope missing", 403);

  try {
    const school = await db.orm.public.Schools.select("disclosureInfo")
      .where({ id: schoolId })
      .first();

    if (!school) {
      return jsonError("School not found", 404);
    }

    return jsonOk({ info: asPlainObject(school.disclosureInfo) });
  } catch (err) {
    console.error("GET disclosure info error:", err);
    return jsonError("Failed to load disclosure info", 500);
  }
}

export async function PUT(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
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
    const current = await db.orm.public.Schools.select("disclosureInfo")
      .where({ id: schoolId })
      .first();

    if (!current) {
      return jsonError("School not found", 404);
    }

    const existingInfo = asPlainObject(current.disclosureInfo);
    const definedUpdates = Object.fromEntries(
      Object.entries(parsed.data).filter(([, v]) => v !== undefined),
    );

    const mergedInfo = {
      ...existingInfo,
      ...definedUpdates,
    };

    const updated = await db.orm.public.Schools.where({ id: schoolId }).update({
      disclosureInfo: mergedInfo,
    });

    if (!updated) {
      return jsonError("School not found", 404);
    }

    return jsonOk({ info: asPlainObject(updated.disclosureInfo) });
  } catch (err) {
    console.error("PUT disclosure info error:", err);
    return jsonError("Failed to update disclosure info", 500);
  }
}
