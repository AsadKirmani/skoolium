import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { updateSchoolSettingsSchema } from "@/lib/validators";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import { resolveGoogleMapEmbedUrl } from "@/lib/maps";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import { requireAdmin } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin"],
  });
  if (!auth.ok) return auth.response;

  const school = await db.orm.public.Schools.select(
    "id",
    "name",
    "slug",
    "schoolType",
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
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school) {
    return NextResponse.json(
      { error: "School not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const lockedType = school.schoolType as SchoolType;
  const content = (school.institutionContent ?? {}) as Record<string, unknown>;
  const { institutionContent: _omitContent, ...safeSchool } = school;

  return NextResponse.json(
    {
      school: {
        ...safeSchool,
        enabledModules: sanitizeEnabledModules(
          lockedType,
          (school.enabledModules ?? {}) as Partial<EnabledModules>,
        ),
        mapEmbedUrl:
          typeof content.mapEmbedUrl === "string" ? content.mapEmbedUrl : "",
      },
    },
    { headers: NO_STORE_HEADERS },
  );
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin"],
  });
  if (!auth.ok) return auth.response;

  const current = await db.orm.public.Schools.select(
    "schoolType",
    "institutionContent",
  )
    .where({ id: auth.session.schoolId! })
    .first();

  if (!current) {
    return NextResponse.json(
      { error: "School not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = updateSchoolSettingsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings data" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const lockedType = current.schoolType as SchoolType;
  const data = parsed.data;
  const existingContent = (current.institutionContent ?? {}) as Record<
    string,
    unknown
  >;

  let resolvedMapUrl =
    typeof existingContent.mapEmbedUrl === "string"
      ? existingContent.mapEmbedUrl
      : "";

  if (data.mapEmbedUrl !== undefined) {
    if (data.mapEmbedUrl === "") {
      resolvedMapUrl = "";
    } else {
      const resolved = await resolveGoogleMapEmbedUrl(data.mapEmbedUrl);
      if (resolved === null) {
        return NextResponse.json(
          {
            error:
              "Could not extract location from this Google Maps link. Paste a valid Google Maps share link (maps.app.goo.gl) or Embed <iframe> code.",
          },
          { status: 400, headers: NO_STORE_HEADERS },
        );
      }
      resolvedMapUrl = resolved;
    }
  }

  const sanitizedModules = sanitizeEnabledModules(
    lockedType,
    data.enabledModules,
  );

  const updated = await db.orm.public.Schools.where({
    id: auth.session.schoolId!,
  }).update({
    name: data.name,
    phone: data.phone,
    email: data.email,
    whatsapp: data.whatsapp,
    address: data.address,
    announcementText: data.announcementText,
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
    return NextResponse.json(
      { error: "School not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const {
    institutionContent: _omitContent,
    disclosureInfo: _omitDisclosure,
    ...safeUpdated
  } = updated;

  return NextResponse.json(
    {
      school: {
        ...safeUpdated,
        enabledModules: sanitizedModules,
        mapEmbedUrl: resolvedMapUrl,
      },
    },
    { headers: NO_STORE_HEADERS },
  );
}