import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { schools } from "@/db/schema";
import { requireSchoolAuth } from "@/lib/auth";
import { updateSchoolSettingsSchema } from "@/lib/validators";

export async function GET() {
  const auth = await requireSchoolAuth(["school_admin"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [school] = await db
    .select({
      id: schools.id,
      name: schools.name,
      slug: schools.slug,
      phone: schools.phone,
      email: schools.email,
      whatsapp: schools.whatsapp,
      address: schools.address,
      marqueeText: schools.marqueeText,
      timings: schools.timings,
      themeConfig: schools.themeConfig,
      enabledModules: schools.enabledModules,
    })
    .from(schools)
    .where(eq(schools.id, auth.session.schoolId!))
    .limit(1);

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

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = updateSchoolSettingsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings data" },
      { status: 400 }
    );
  }

  const data = parsed.data;

  const [updated] = await db
    .update(schools)
    .set({
      name: data.name,
      phone: data.phone,
      email: data.email,
      whatsapp: data.whatsapp,
      address: data.address,
      marqueeText: data.marqueeText,
      timings: {
        summer: data.timings.summer || undefined,
        winter: data.timings.winter || undefined,
        office: data.timings.office || undefined,
      },
      themeConfig: data.themeConfig,
      enabledModules: data.enabledModules,
    })
    .where(eq(schools.id, auth.session.schoolId!))
    .returning();

  return NextResponse.json({ school: updated });
}