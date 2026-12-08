import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import {
  createDisclosureDocSchema,
  updateDisclosureDocSchema,
} from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  const docs = await db.orm.public.DisclosureDocs.where({
    schoolId: auth.session.schoolId!,
  })
    .orderBy([(d) => d.displayOrder.asc(), (d) => d.code.asc()])
    .all();

  return NextResponse.json({ docs }, { headers: NO_STORE_HEADERS });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createDisclosureDocSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const created = await db.orm.public.DisclosureDocs.create({
    schoolId: auth.session.schoolId!,
    code: parsed.data.code,
    title: parsed.data.title,
    fileUrl: parsed.data.fileUrl,
    fileSizeLabel: parsed.data.fileSizeLabel?.trim() || null,
    displayOrder: parsed.data.displayOrder,
  });

  return NextResponse.json(
    { doc: created },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = updateDisclosureDocSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const rawObj =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const { id, ...updates } = parsed.data;

  // Prevent Zod .default(0) from resetting displayOrder when omitted in partial PATCH
  if (!("displayOrder" in rawObj)) {
    delete updates.displayOrder;
  }

  if (updates.fileSizeLabel !== undefined) {
    updates.fileSizeLabel = updates.fileSizeLabel?.trim() || null;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No fields to update" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const updated = await db.orm.public.DisclosureDocs.where({
    id,
    schoolId: auth.session.schoolId!,
  }).update(updates);

  if (!updated) {
    return NextResponse.json(
      { error: "Document not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json({ doc: updated }, { headers: NO_STORE_HEADERS });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json(
      { error: "Valid document ID is required" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const deleted = await db.orm.public.DisclosureDocs.where({
    id,
    schoolId: auth.session.schoolId!,
  }).delete();

  if (!deleted) {
    return NextResponse.json(
      { error: "Document not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
}