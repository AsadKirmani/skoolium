import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import { resolveGoogleMapEmbedUrl } from "@/lib/maps";
import { controlDb } from "@/lib/prisma/resolver";
import { cleanupPublicAsset } from "@/lib/storage";
import type { SchoolType } from "@/lib/theme-tokens";
import { updateSchoolSettingsSchema } from "@/lib/validators";
import type { EnabledModules } from "@/types/school";

function asPlainObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export async function GET() {
  const auth = await requireAdmin({
    permission: "school.profile.edit",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const school = await controlDb.orm.public.Schools.select(
    "id",
    "name",
    "slug",
    "customDomain",
    "schoolType",
    "logoUrl",
    "phone",
    "email",
    "whatsapp",
    "address",
    "announcementText",
    "timings",
    "themeConfig",
    "enabledModules",
    "institutionContent",
  )
    .where({ id: auth.session.schoolId })
    .first();

  if (!school) {
    return jsonError("School not found", 404);
  }

  const lockedType = school.schoolType as SchoolType;
  const content = asPlainObject(school.institutionContent);
  const { institutionContent: _omitContent, ...safeSchool } = school;

  return jsonOk({
    school: {
      ...safeSchool,
      enabledModules: sanitizeEnabledModules(
        lockedType,
        (school.enabledModules ?? {}) as Partial<EnabledModules>,
      ),
      mapEmbedUrl:
        typeof content.mapEmbedUrl === "string" ? content.mapEmbedUrl : "",
    },
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    permission: "school.profile.edit",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const schoolId = auth.session.schoolId;

  const current = await controlDb.orm.public.Schools.select(
    "schoolType",
    "logoUrl",
    "enabledModules",
    "institutionContent",
  )
    .where({ id: schoolId })
    .first();

  if (!current) {
    return jsonError("School not found", 404);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = updateSchoolSettingsSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid settings data",
      400,
    );
  }

  const lockedType = current.schoolType as SchoolType;
  const data = parsed.data;
  const existingContent = asPlainObject(current.institutionContent);

  let resolvedMapUrl =
    typeof existingContent.mapEmbedUrl === "string"
      ? existingContent.mapEmbedUrl
      : "";

  if (data.mapEmbedUrl !== undefined) {
    const trimmedMapUrl = data.mapEmbedUrl.trim();
    if (trimmedMapUrl === "") {
      resolvedMapUrl = "";
    } else {
      const resolved = await resolveGoogleMapEmbedUrl(trimmedMapUrl);
      if (resolved === null) {
        return jsonError(
          "Could not extract location from this Google Maps link. Paste a valid Google Maps share link (maps.app.goo.gl) or Embed <iframe> code.",
          400,
        );
      }
      resolvedMapUrl = resolved;
    }
  }

  // Only tenant-optional modules can be toggled by school_admin; preserve platform-controlled flags
  const existingModules = sanitizeEnabledModules(
    lockedType,
    (current.enabledModules ?? {}) as Partial<EnabledModules>,
  );
  const sanitizedModules = sanitizeEnabledModules(lockedType, {
    ...existingModules,
    ...(data.enabledModules?.achievements !== undefined
      ? { achievements: data.enabledModules.achievements }
      : {}),
    ...(data.enabledModules?.mandatoryDisclosure !== undefined
      ? { mandatoryDisclosure: data.enabledModules.mandatoryDisclosure }
      : {}),
    ...(data.enabledModules?.tcVerification !== undefined
      ? { tcVerification: data.enabledModules.tcVerification }
      : {}),
  });

  const updated = await controlDb.orm.public.Schools.where({
    id: schoolId,
  }).update({
    name: data.name,
    phone: data.phone,
    email: data.email,
    whatsapp: data.whatsapp,
    address: data.address,
    announcementText: data.announcementText,
    logoUrl: data.logoUrl,
    timings: {
      ...(data.timings.summer ? { summer: data.timings.summer } : {}),
      ...(data.timings.winter ? { winter: data.timings.winter } : {}),
      ...(data.timings.office ? { office: data.timings.office } : {}),
    },
    themeConfig: {
      ...data.themeConfig,
      school_type: lockedType,
    },
    enabledModules: sanitizedModules,
    institutionContent: {
      ...existingContent,
      mapEmbedUrl: resolvedMapUrl,
    },
  });

  if (!updated) {
    return jsonError("School not found", 404);
  }

  const prevLogoUrl = current.logoUrl?.trim() || null;
  const nextLogoUrl = updated.logoUrl?.trim() || null;
  if (prevLogoUrl && prevLogoUrl !== nextLogoUrl) {
    try {
      await cleanupPublicAsset(schoolId, prevLogoUrl, "logo");
    } catch (err) {
      console.error("Failed to cleanup replaced school logo:", err);
    }
  }

  const {
    institutionContent: _omitContent,
    disclosureInfo: _omitDisclosure,
    dbConnectionRef: _omitDbRef,
    ...safeUpdated
  } = updated;

  return jsonOk({
    school: {
      ...safeUpdated,
      enabledModules: sanitizedModules,
      mapEmbedUrl: resolvedMapUrl,
    },
  });
}
