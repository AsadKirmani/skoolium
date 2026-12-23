import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { SchoolType } from "@/lib/theme-tokens";
import {
  isSchoolModuleActive,
  sanitizeEnabledModules,
  type SchoolModuleKey,
} from "@/lib/institution-capabilities";
import type { EnabledModules } from "@/types/school";
import { resolveHostContext } from "@/lib/tenant";
import { controlDb } from "./prisma/resolver";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;

  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.trim().length < 32) {
      throw new Error(
        "CRITICAL: JWT_SECRET must be set and at least 32 characters in production.",
      );
    }
  }

  return new TextEncoder().encode(
    secret && secret.trim().length > 0
      ? secret.trim()
      : "dev-only-secret-change-in-prod",
  );
}

const COOKIE_NAME = "school_cms_session";

export type UserRole =
  "super_admin" | "school_admin" | "cms_manager" | "crm_manager";

const VALID_ROLES = new Set<string>([
  "super_admin",
  "school_admin",
  "cms_manager",
  "crm_manager",
]);

export interface SessionPayload {
  userId: string;
  schoolId: string | null;
  schoolType?: SchoolType | null;
  enabledModules?: EnabledModules;
  role: UserRole;
  name: string;
  email: string;
}

export async function createSession(payload: SessionPayload) {
  const token = await new SignJWT({
    userId: payload.userId,
    schoolId: payload.schoolId,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });
    const userId = typeof payload.userId === "string" ? payload.userId : null;
    if (!userId) return null;

    const dbUser = await controlDb.orm.public.Users.select(
      "id",
      "schoolId",
      "role",
      "name",
      "email",
      "isActive",
    )
      .where({ id: userId })
      .first();

    if (!dbUser || !dbUser.isActive) return null;
    if (!VALID_ROLES.has(dbUser.role)) return null;

    // Invalidate stale JWT if user's tenant assignment changed after login
    if (
      "schoolId" in payload &&
      payload.schoolId !== undefined &&
      payload.schoolId !== dbUser.schoolId
    ) {
      return null;
    }

    const role = dbUser.role as UserRole;

    // Enforce strict role <-> tenant boundary
    if (role === "super_admin" && dbUser.schoolId !== null) return null;
    if (role !== "super_admin" && !dbUser.schoolId) return null;

    const hostCtx = await resolveHostContext();
    if (hostCtx.kind === "unknown") return null;

    if (hostCtx.kind === "tenant") {
      if (role === "super_admin" || dbUser.schoolId !== hostCtx.school.id) {
        return null;
      }
    }

    let schoolType: SchoolType | null = null;
    let enabledModules: EnabledModules | undefined;

    if (dbUser.schoolId) {
      const school = await controlDb.orm.public.Schools.select(
        "id",
        "schoolType",
        "isActive",
        "provisioningStatus",
        "enabledModules",
      )
        .where({ id: dbUser.schoolId })
        .first();

      if (
        !school ||
        !school.isActive ||
        school.provisioningStatus !== "active"
      ) {
        return null;
      }
      schoolType = school.schoolType as SchoolType;
      enabledModules = sanitizeEnabledModules(
        schoolType,
        (school.enabledModules ?? {}) as Partial<EnabledModules>,
      );
    }

    return {
      userId: dbUser.id,
      schoolId: dbUser.schoolId,
      schoolType,
      enabledModules,
      role,
      name: dbUser.name,
      email: dbUser.email,
    };
  } catch {
    return null;
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

/**
 * @deprecated Prefer `requireAdmin` from `@/lib/guards`.
 */
export async function requireSchoolAuth(
  allowedRoles?: UserRole[],
  requiredModule?: SchoolModuleKey,
) {
  const session = await getSession();
  if (!session) {
    return { error: "Unauthorized", status: 401 as const, session: null };
  }
  if (!session.schoolId) {
    return {
      error: "School context missing",
      status: 403 as const,
      session: null,
    };
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      error: "Forbidden for your role",
      status: 403 as const,
      session: null,
    };
  }
  if (
    requiredModule &&
    (!session.schoolType ||
      !isSchoolModuleActive(
        session.schoolType,
        session.enabledModules,
        requiredModule,
      ))
  ) {
    return {
      error: "This module is disabled or unavailable for your institution",
      status: 403 as const,
      session: null,
    };
  }
  return { error: null, status: 200 as const, session };
}
