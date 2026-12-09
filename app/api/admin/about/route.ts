import { NextRequest } from "next/server";
import { db } from "@/prisma/db";
import { updateAboutSchema } from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";

function asPlainObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export async function GET() {
  const auth = await requireAdmin({ roles: ["school_admin", "cms_manager"] });
  if (!auth.ok) return auth.response;

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school) return jsonError("School not found", 404);

  const content = asPlainObject(school.institutionContent);
  return jsonOk({ about: asPlainObject(content.about) });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin({ roles: ["school_admin", "cms_manager"] });
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = updateAboutSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input", 400);
  }

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school) return jsonError("School not found", 404);

  const existingContent = asPlainObject(school.institutionContent);
  const nextAbout = {
    ...asPlainObject(existingContent.about),
    ...parsed.data.about,
  };

  await db.orm.public.Schools.where({ id: auth.session.schoolId! }).update({
    institutionContent: {
      ...existingContent,
      about: nextAbout,
    },
  });

  return jsonOk({ ok: true, about: nextAbout });
}