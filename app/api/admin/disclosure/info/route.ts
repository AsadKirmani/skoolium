import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { disclosureInfoSchema } from "@/lib/validators";

function getSchoolScope(
  session: Awaited<ReturnType<typeof getSession>>,
  allowedRoles: Array<"school_admin" | "clerk">
) {
  if (!session || !session.schoolId) return null;
  if (!allowedRoles.includes(session.role as "school_admin" | "clerk")) {
    return null;
  }
  return session.schoolId;
}

export async function GET() {
  const session = await getSession();
  const schoolId = getSchoolScope(session, ["school_admin", "clerk"]);
  if (!schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const school = await db.orm.public.Schools
    .select("disclosureInfo")
    .where({ id: schoolId })
    .first();

  return NextResponse.json({ info: school?.disclosureInfo ?? {} });
}

export async function PUT(req: Request) {
  const session = await getSession();
  const schoolId = getSchoolScope(session, ["school_admin"]);
  if (!schoolId) {
    return NextResponse.json(
      { error: "Only school admin can update disclosure info" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = disclosureInfoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const updated = await db.orm.public.Schools
    .where({ id: schoolId })
    .update({ disclosureInfo: parsed.data });

  if (!updated) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  return NextResponse.json({ info: updated.disclosureInfo ?? {} });
}
