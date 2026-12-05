import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireSchoolAuth } from "@/lib/auth";
import { institutionContentSchema } from "@/lib/validators";

export async function GET() {
  const auth = await requireSchoolAuth(["school_admin", "clerk"], "campusLife");
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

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
  const auth = await requireSchoolAuth(["school_admin"], "campusLife");
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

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
