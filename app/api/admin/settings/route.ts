import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { updateSchoolSettingsSchema } from "@/lib/validators";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import { resolveGoogleMapEmbedUrl } from "@/lib/maps";
import type { SchoolType } from "@/lib/theme-tokens";
import { requireAdmin } from "@/lib/guards";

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
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const content = (school.institutionContent ?? {}) as Record<string, unknown>;

  return NextResponse.json({
    school: {
      ...school,
      mapEmbedUrl: (content.mapEmbedUrl as string) ?? "",
    },
  });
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
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 },
    );
  }

  const parsed = updateSchoolSettingsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings data" },
      { status: 400 },
    );
  }

  const lockedType = current.schoolType as SchoolType;
  const data = parsed.data;

  let resolvedMapUrl = "";
  if (data.mapEmbedUrl) {
    const resolved = await resolveGoogleMapEmbedUrl(data.mapEmbedUrl);
    if (resolved === null) {
      return NextResponse.json(
        {
          error:
            "Could not extract location from this Google Maps link. Try typing your school name & city instead.",
        },
        { status: 400 },
      );
    }
    resolvedMapUrl = resolved;
  }

  const existingContent = (current.institutionContent ?? {}) as Record<
    string,
    unknown
  >;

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
    enabledModules: sanitizeEnabledModules(lockedType, data.enabledModules),
    institutionContent: {
      ...existingContent,
      mapEmbedUrl: resolvedMapUrl,
      ...(data.hiddenNavModules !== undefined
        ? { hiddenNavModules: data.hiddenNavModules }
        : {}),
    },
  });

  return NextResponse.json({
    school: {
      ...updated,
      mapEmbedUrl: resolvedMapUrl,
    },
  });
}