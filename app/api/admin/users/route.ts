import bcrypt from "bcryptjs";
import { z } from "zod";
import { controlDb } from "@/lib/prisma/resolver";
import {
  jsonError,
  jsonOk,
  parseDeleteId,
  parseJsonBody,
} from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";

const STAFF_ROLES = ["school_admin", "cms_manager", "crm_manager"] as const;

const createUserSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(100),
    email: z.string().trim().email("Valid email is required").max(160),
    password: z
      .string()
      .min(10, "Password must be at least 10 characters")
      .max(200),
    role: z.enum(STAFF_ROLES),
    isActive: z.boolean().default(true),
  })
  .strict();

const updateUserSchema = z
  .object({
    id: z.string().uuid("Invalid user ID"),
    name: z.string().trim().min(2, "Name is required").max(100).optional(),
    role: z.enum(STAFF_ROLES).optional(),
    isActive: z.boolean().optional(),
    password: z
      .string()
      .min(10, "Password must be at least 10 characters")
      .max(200)
      .optional(),
  })
  .strict()
  .refine(
    (d) =>
      d.name !== undefined ||
      d.role !== undefined ||
      d.isActive !== undefined ||
      d.password !== undefined,
    { message: "Provide at least one field to update" },
  );

function sanitizeUser<
  T extends {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    createdAt?: Date;
  },
>(u: T) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    isActive: u.isActive,
    ...(u.createdAt ? { createdAt: u.createdAt } : {}),
  };
}

export async function GET() {
  const auth = await requireAdmin({
    permission: "school.users.manage",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) {
    return jsonError("School scope missing", 403);
  }

  const users = await controlDb.orm.public.Users.select(
    "id",
    "name",
    "email",
    "role",
    "isActive",
    "createdAt",
  )
    .where({ schoolId })
    .orderBy((u) => u.createdAt.desc())
    .all();

  return jsonOk({
    users,
    currentUserId: auth.session.userId,
  });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    permission: "school.users.manage",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = createUserSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid user payload",
      400,
    );
  }

  const email = parsed.data.email.toLowerCase();

  try {
    const existing = await controlDb.orm.public.Users.select("id")
      .where({ email })
      .first();

    if (existing) {
      return jsonError("An account with this email already exists", 409);
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const created = await controlDb.orm.public.Users.create({
      schoolId,
      name: parsed.data.name,
      email,
      passwordHash,
      role: parsed.data.role,
      isActive: parsed.data.isActive,
    });

    return jsonOk({ user: sanitizeUser(created) }, 201);
  } catch (err: unknown) {
    const pgError = err as { code?: string; cause?: { code?: string } };
    if (pgError?.code === "23505" || pgError?.cause?.code === "23505") {
      return jsonError("An account with this email already exists", 409);
    }
    console.error("POST /api/admin/users error:", err);
    return jsonError("Failed to create staff user", 500);
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    permission: "school.users.manage",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = updateUserSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid update payload",
      400,
    );
  }

  const { id, name, role, isActive, password } = parsed.data;
  const isSelf = id === auth.session.userId;

  if (isSelf && isActive === false) {
    return jsonError("You cannot deactivate your own account", 400);
  }
  if (isSelf && role !== undefined && role !== "school_admin") {
    return jsonError("You cannot demote your own admin role", 400);
  }

  const existing = await controlDb.orm.public.Users.select(
    "id",
    "role",
    "isActive",
  )
    .where({ id, schoolId })
    .first();

  if (!existing) {
    return jsonError("User not found", 404);
  }

  const updates: {
    name?: string;
    role?: (typeof STAFF_ROLES)[number];
    isActive?: boolean;
    passwordHash?: string;
  } = {};

  if (name !== undefined) updates.name = name;
  if (role !== undefined) updates.role = role;
  if (isActive !== undefined) updates.isActive = isActive;
  if (password !== undefined) {
    updates.passwordHash = await bcrypt.hash(password, 12);
  }

  const updated = await controlDb.orm.public.Users.where({
    id,
    schoolId,
  }).update(updates);

  if (!updated) {
    return jsonError("User not found", 404);
  }

  return jsonOk({ user: sanitizeUser(updated) });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    permission: "school.users.manage",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId) {
    return jsonError("School scope missing", 403);
  }

  const parsedId = await parseDeleteId(req, "user ID");
  if (!parsedId.ok) return parsedId.response;

  if (parsedId.id === auth.session.userId) {
    return jsonError("You cannot delete your own account", 400);
  }

  const deleted = await controlDb.orm.public.Users.where({
    id: parsedId.id,
    schoolId,
  }).delete();

  if (!deleted) {
    return jsonError("User not found", 404);
  }

  return jsonOk({ ok: true });
}