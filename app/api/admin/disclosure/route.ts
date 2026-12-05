import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import {
  createDisclosureDocSchema,
  updateDisclosureDocSchema,
} from "@/lib/validators";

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

  const docs = await db.orm.public.DisclosureDocs
    .where({ schoolId })
    .orderBy([(d) => d.displayOrder.asc(), (d) => d.code.asc()])
    .all();

  return NextResponse.json({ docs });
}

export async function POST(req: Request) {
  const session = await getSession();
  const schoolId = getSchoolScope(session, ["school_admin", "clerk"]);
  if (!schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createDisclosureDocSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const created = await db.orm.public.DisclosureDocs.create({
    schoolId,
    code: parsed.data.code,
    title: parsed.data.title,
    fileUrl: parsed.data.fileUrl,
    fileSizeLabel: parsed.data.fileSizeLabel ?? null,
    displayOrder: parsed.data.displayOrder,
  });

  return NextResponse.json({ doc: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  const schoolId = getSchoolScope(session, ["school_admin"]);
  if (!schoolId) {
    return NextResponse.json(
      { error: "Only school admin can update disclosure documents" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = updateDisclosureDocSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const { id, ...updates } = parsed.data;
  const updated = await db.orm.public.DisclosureDocs
    .where({ id, schoolId })
    .update(updates);

  if (!updated) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return NextResponse.json({ doc: updated });
}

export async function DELETE(req: Request) {
  const session = await getSession();
  const schoolId = getSchoolScope(session, ["school_admin"]);
  if (!schoolId) {
    return NextResponse.json(
      { error: "Only school admin can delete disclosure documents" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Document ID is required" }, { status: 400 });
  }

  const deleted = await db.orm.public.DisclosureDocs
    .where({ id, schoolId })
    .delete();

  if (!deleted) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
