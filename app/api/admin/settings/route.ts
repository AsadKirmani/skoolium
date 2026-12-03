import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { schools, type ThemeConfig, type EnabledModules, type SchoolTimings } from "@/db/schema";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    .where(eq(schools.id, session.schoolId))
    .limit(1);

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  return NextResponse.json({ school });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !session.schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.role !== "school_admin" && session.role !== "super_admin") {
    return NextResponse.json({ error: "Only school admins can update settings" }, { status: 403 });
  }

  const body = await req.json();

  const [updated] = await db
    .update(schools)
    .set({
      name: body.name?.trim(),
      phone: body.phone?.trim() || null,
      email: body.email?.trim() || null,
      whatsapp: body.whatsapp?.trim() || null,
      address: body.address?.trim() || null,
      marqueeText: body.marqueeText?.trim() || null,
      timings: (body.timings ?? {}) as SchoolTimings,
      themeConfig: body.themeConfig as ThemeConfig,
      enabledModules: body.enabledModules as EnabledModules,
    })
    .where(eq(schools.id, session.schoolId))
    .returning();

  return NextResponse.json({ school: updated });
}