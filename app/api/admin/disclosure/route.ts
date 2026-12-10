import { db } from "@/prisma/db";
import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
} from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import {
  createDisclosureDocSchema,
  updateDisclosureDocSchema,
} from "@/lib/validators";

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const docs = await db.orm.public.DisclosureDocs.where({
    schoolId: auth.session.schoolId,
  })
    .orderBy([(d) => d.displayOrder.asc(), (d) => d.code.asc()])
    .all();

  return jsonOk({ docs });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = createDisclosureDocSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input", 400);
  }

  const created = await db.orm.public.DisclosureDocs.create({
    schoolId: auth.session.schoolId,
    code: parsed.data.code,
    title: parsed.data.title,
    fileUrl: parsed.data.fileUrl,
    fileSizeLabel: parsed.data.fileSizeLabel?.trim() || null,
    displayOrder: parsed.data.displayOrder,
  });

  return jsonOk({ doc: created }, 201);
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = updateDisclosureDocSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input", 400);
  }

  const rawObj =
    body.data && typeof body.data === "object"
      ? (body.data as Record<string, unknown>)
      : {};
  const { id, ...updates } = parsed.data;

  // Prevent Zod .default(0) from resetting displayOrder when omitted in partial PATCH
  if (!("displayOrder" in rawObj)) {
    delete updates.displayOrder;
  }

  if (updates.fileSizeLabel !== undefined) {
    updates.fileSizeLabel = updates.fileSizeLabel?.trim() || null;
  }

  if (Object.keys(updates).length === 0) {
    return jsonError("No fields to update", 400);
  }

  const updated = await db.orm.public.DisclosureDocs.where({
    id,
    schoolId: auth.session.schoolId,
  }).update(updates);

  if (!updated) {
    return jsonError("Document not found", 404);
  }

  return jsonOk({ doc: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const parsedId = await parseDeleteId(req, "document ID");
  if (!parsedId.ok) return parsedId.response;

  const deleted = await db.orm.public.DisclosureDocs.where({
    id: parsedId.id,
    schoolId: auth.session.schoolId,
  }).delete();

  if (!deleted) {
    return jsonError("Document not found", 404);
  }

  return jsonOk({ ok: true });
}