import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireSchoolAuth } from "@/lib/auth";
import { updateSchoolSettingsSchema } from "@/lib/validators";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";

export async function GET() {
  const auth = await requireSchoolAuth(["school_admin"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const school = await db.orm.public.Schools.select(
    "id",
    "name",
    "slug",
    "schoolType",
    "phone",
    "email",
    "whatsapp",
    "address",
    "marqueeText",
    "timings",
    "themeConfig",
    "enabledModules",
  )
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  return NextResponse.json({ school });
}

export async function PATCH(req: Request) {
  const auth = await requireSchoolAuth(["school_admin"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const current = await db.orm.public.Schools.select("schoolType")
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

  const updated = await db.orm.public.Schools.where({
    id: auth.session.schoolId!,
  }).update({
    name: data.name,
    phone: data.phone,
    email: data.email,
    whatsapp: data.whatsapp,
    address: data.address,
    marqueeText: data.marqueeText,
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
  });

  return NextResponse.json({ school: updated });
}
