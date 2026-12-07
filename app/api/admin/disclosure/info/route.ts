import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { disclosureInfoSchema } from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";


export async function GET() {
   const auth = await requireAdmin({
          roles: ["school_admin", "cms_manager"],
          module: "mandatoryDisclosure",
        });
        if (!auth.ok) return auth.response;

  const school = await db.orm.public.Schools
    .select("disclosureInfo")
    .where({ id: auth.session.schoolId })
    .first();

  return NextResponse.json({ info: school?.disclosureInfo ?? {} });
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
      { status: 400 }
    );
  }

  const updated = await db.orm.public.Schools
    .where({ id: auth.session.schoolId })
    .update({ disclosureInfo: parsed.data });

  if (!updated) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  return NextResponse.json({ info: updated.disclosureInfo ?? {} });
}
