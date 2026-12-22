import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
} from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { createProgramSchema, updateProgramSchema } from "@/lib/validators";

const NULLABLE_TEXT_FIELDS = [
  "eligibility",
  "durationOrAge",
  "feeSummary",
  "intake",
  "description",
  "syllabusUrl",
] as const;

export async function GET() {
  const auth = await requireAdmin({
    permission: "cms.content.view",
    module: "programs",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const items = await auth.tenantDb.orm.public.Programs.orderBy([
    (p) => p.displayOrder.asc(),
    (p) => p.createdAt.desc(),
  ]).all();

  return jsonOk({ programs: items });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
    module: "programs",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = createProgramSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid program data",
      400,
    );
  }

  const d = parsed.data;
  const created = await auth.tenantDb.orm.public.Programs.create({
    category: d.category,
    title: d.title,
    eligibility: d.eligibility || null,
    durationOrAge: d.durationOrAge || null,
    feeSummary: d.feeSummary || null,
    intake: d.intake || null,
    description: d.description || null,
    syllabusUrl: d.syllabusUrl || null,
    displayOrder: d.displayOrder,
    isPublished: d.isPublished,
  });

  return jsonOk({ program: created }, 201);
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
    module: "programs",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = updateProgramSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid update payload",
      400,
    );
  }

  const rawObj =
    body.data && typeof body.data === "object"
      ? (body.data as Record<string, unknown>)
      : {};
  const { id, ...updates } = parsed.data;

  // Strip any omitted fields so Zod defaults/transforms never overwrite existing data
  for (const key of Object.keys(updates) as (keyof typeof updates)[]) {
    if (!(key in rawObj)) {
      delete updates[key];
    }
  }
  if (!("displayOrder" in rawObj)) {
    delete updates.displayOrder;
  }
  if (!("isPublished" in rawObj)) {
    delete updates.isPublished;
  }

  for (const field of NULLABLE_TEXT_FIELDS) {
    if (updates[field] !== undefined) {
      updates[field] = updates[field] || null;
    }
  }

  if (Object.keys(updates).length === 0) {
    return jsonError("No fields to update", 400);
  }

  const updated = await auth.tenantDb.orm.public.Programs.where({
    id,
  }).update(updates);

  if (!updated) {
    return jsonError("Program not found", 404);
  }

  return jsonOk({ program: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.delete",
    module: "programs",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const parsedId = await parseDeleteId(req, "program ID");
  if (!parsedId.ok) return parsedId.response;

  const deleted = await auth.tenantDb.orm.public.Programs.where({
    id: parsedId.id,
  }).delete();

  if (!deleted) {
    return jsonError("Program not found", 404);
  }

  return jsonOk({ ok: true });
}
