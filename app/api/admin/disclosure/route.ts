import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
} from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { cleanupPublicAsset } from "@/lib/storage";
import {
  createDisclosureDocSchema,
  updateDisclosureDocSchema,
} from "@/lib/validators";

export async function GET() {
  const auth = await requireAdmin({
    permission: "cms.content.view",
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }
  if (!auth.tenantDb) {
    return jsonError("Tenant database unavailable", 503);
  }

  const docs = await auth.tenantDb.orm.public.DisclosureDocs.orderBy([
    (d) => d.displayOrder.asc(),
    (d) => d.code.asc(),
  ]).all();

  return jsonOk({ docs });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }
  if (!auth.tenantDb) {
    return jsonError("Tenant database unavailable", 503);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = createDisclosureDocSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid input", 400);
  }

  const created = await auth.tenantDb.orm.public.DisclosureDocs.create({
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
    permission: "cms.content.write",
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) {
    return jsonError("School scope missing", 403);
  }
  if (!auth.tenantDb) {
    return jsonError("Tenant database unavailable", 503);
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

  // Prevent default displayOrder from overwriting when omitted in partial PATCH
  if (!("displayOrder" in rawObj)) {
    delete updates.displayOrder;
  }

  if (updates.fileSizeLabel !== undefined) {
    updates.fileSizeLabel = updates.fileSizeLabel?.trim() || null;
  }

  if (Object.keys(updates).length === 0) {
    return jsonError("No fields to update", 400);
  }

  const existing =
    updates.fileUrl !== undefined
      ? await auth.tenantDb.orm.public.DisclosureDocs.select("fileUrl")
          .where({ id })
          .first()
      : null;

  const updated = await auth.tenantDb.orm.public.DisclosureDocs.where({
    id,
  }).update(updates);

  if (!updated) {
    return jsonError("Document not found", 404);
  }

  if (
    existing?.fileUrl &&
    updates.fileUrl &&
    existing.fileUrl !== updates.fileUrl
  ) {
    try {
      await cleanupPublicAsset(schoolId, existing.fileUrl, "disclosure");
    } catch (err) {
      console.error("Failed to cleanup replaced disclosure PDF:", err);
    }
  }

  return jsonOk({ doc: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.delete",
    module: "mandatoryDisclosure",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) {
    return jsonError("School scope missing", 403);
  }
  if (!auth.tenantDb) {
    return jsonError("Tenant database unavailable", 503);
  }

  const parsedId = await parseDeleteId(req, "document ID");
  if (!parsedId.ok) return parsedId.response;

  const existing = await auth.tenantDb.orm.public.DisclosureDocs.select(
    "fileUrl",
  )
    .where({ id: parsedId.id })
    .first();

  if (!existing) {
    return jsonError("Document not found", 404);
  }

  await auth.tenantDb.orm.public.DisclosureDocs.where({
    id: parsedId.id,
  }).delete();

  if (existing.fileUrl) {
    try {
      await cleanupPublicAsset(schoolId, existing.fileUrl, "disclosure");
    } catch (err) {
      console.error("Failed to cleanup deleted disclosure PDF:", err);
    }
  }

  return jsonOk({ ok: true });
}
