import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireSchoolAuth } from "@/lib/auth";
import { institutionContentSchema } from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";

export async function GET() {
  const auth = await requireAdmin({
      roles: ["school_admin", "cms_manager"],
    });
    if (!auth.ok) return auth.response;

  const school = await db.orm.public.Schools.select("institutionContent")
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  return NextResponse.json({
    institutionContent: school.institutionContent ?? {},
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
      roles: ["school_admin", "cms_manager"],
    });
    if (!auth.ok) return auth.response;

  const parsed = institutionContentSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid content payload" },
      { status: 400 },
    );
  }

  const schoolType = auth.session.schoolType!;
  const scopedPayload = {
    [schoolType]: parsed.data[schoolType] ?? {},
  };

  const updated = await db.orm.public.Schools.where({
    id: auth.session.schoolId!,
  }).update({ institutionContent: scopedPayload });

  if (!updated) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  return NextResponse.json({
    institutionContent: updated.institutionContent ?? {},
  });
}
