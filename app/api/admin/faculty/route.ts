import { db } from "@/prisma/db";
import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
} from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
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
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const items = await db.orm.public.Faculty.where({
    schoolId: auth.session.schoolId,
  })
    .orderBy([(f) => f.displayOrder.asc(), (f) => f.createdAt.desc()])
    .all();

  return jsonOk({ faculty: items });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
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
  const created = await db.orm.public.Faculty.create({
    schoolId: auth.session.schoolId,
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
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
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

  // Prevent Zod defaults on createFacultySchema from overwriting omitted fields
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

  const updated = await db.orm.public.Faculty.where({
    id,
    schoolId: auth.session.schoolId,
  }).update(updates);

  if (!updated) {
    return jsonError("Faculty member not found", 404);
  }

  return jsonOk({ member: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const parsedId = await parseDeleteId(req, "faculty ID");
  if (!parsedId.ok) return parsedId.response;

  const deleted = await db.orm.public.Faculty.where({
    id: parsedId.id,
    schoolId: auth.session.schoolId,
  }).delete();

  if (!deleted) {
    return jsonError("Faculty member not found", 404);
  }

  return jsonOk({ ok: true });
}