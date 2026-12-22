import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
} from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { cleanupPublicAsset } from "@/lib/storage";
import { createFacultySchema, updateFacultySchema } from "@/lib/validators";

const NULLABLE_TEXT_FIELDS = [
  "department",
  "qualification",
  "experience",
  "photoUrl",
  "bio",
] as const;

export async function GET() {
  const auth = await requireAdmin({
    permission: "cms.content.view",
    module: "faculty",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const items = await auth.tenantDb.orm.public.Faculty.orderBy([
    (f) => f.displayOrder.asc(),
    (f) => f.createdAt.desc(),
  ]).all();

  return jsonOk({ faculty: items });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
    module: "faculty",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = createFacultySchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid faculty data",
      400,
    );
  }

  const d = parsed.data;
  const created = await auth.tenantDb.orm.public.Faculty.create({
    name: d.name,
    designation: d.designation,
    department: d.department || null,
    qualification: d.qualification || null,
    experience: d.experience || null,
    photoUrl: d.photoUrl || null,
    bio: d.bio || null,
    displayOrder: d.displayOrder,
    isPublished: d.isPublished,
  });

  return jsonOk({ member: created }, 201);
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
    module: "faculty",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = updateFacultySchema.safeParse(body.data);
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

  for (const field of NULLABLE_TEXT_FIELDS) {
    if (updates[field] !== undefined) {
      updates[field] = updates[field] || null;
    }
  }

  if (Object.keys(updates).length === 0) {
    return jsonError("No fields to update", 400);
  }

  const existing =
    "photoUrl" in updates
      ? await auth.tenantDb.orm.public.Faculty.select("photoUrl")
          .where({ id })
          .first()
      : null;

  const updated = await auth.tenantDb.orm.public.Faculty.where({
    id,
  }).update(updates);

  if (!updated) {
    return jsonError("Faculty member not found", 404);
  }

  if (
    existing?.photoUrl &&
    "photoUrl" in updates &&
    existing.photoUrl !== updated.photoUrl
  ) {
    try {
      await cleanupPublicAsset(schoolId, existing.photoUrl, "faculty");
    } catch (err) {
      console.error("Failed to cleanup replaced faculty photo:", err);
    }
  }

  return jsonOk({ member: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.delete",
    module: "faculty",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const parsedId = await parseDeleteId(req, "faculty ID");
  if (!parsedId.ok) return parsedId.response;

  const existing = await auth.tenantDb.orm.public.Faculty.select(
    "id",
    "photoUrl",
  )
    .where({ id: parsedId.id })
    .first();

  if (!existing) {
    return jsonError("Faculty member not found", 404);
  }

  await auth.tenantDb.orm.public.Faculty.where({
    id: existing.id,
  }).delete();

  if (existing.photoUrl) {
    try {
      await cleanupPublicAsset(schoolId, existing.photoUrl, "faculty");
    } catch (err) {
      console.error("Failed to cleanup deleted faculty photo:", err);
    }
  }

  return jsonOk({ ok: true });
}
