import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { disclosureInfoSchema } from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  const school = await db.orm.public.Schools.select("disclosureInfo")
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school) {
    return NextResponse.json(
      { error: "School not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { info: school.disclosureInfo ?? {} },
    { headers: NO_STORE_HEADERS },
  );
}

export async function PUT(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = disclosureInfoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const schoolId = auth.session.schoolId!;
  const current = await db.orm.public.Schools.select("disclosureInfo")
    .where({ id: schoolId })
    .first();

  if (!current) {
    return NextResponse.json(
      { error: "School not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const existingInfo =
    current.disclosureInfo && typeof current.disclosureInfo === "object"
      ? (current.disclosureInfo as Record<string, unknown>)
      : {};

  const mergedInfo = {
    ...existingInfo,
    ...parsed.data,
  };

  const updated = await db.orm.public.Schools.where({ id: schoolId }).update({
    disclosureInfo: mergedInfo,
  });

  if (!updated) {
    return NextResponse.json(
      { error: "School not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { info: updated.disclosureInfo ?? {} },
    { headers: NO_STORE_HEADERS },
  );
}