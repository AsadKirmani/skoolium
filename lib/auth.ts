import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "@/prisma/db";
import type { SchoolType } from "@/lib/theme-tokens";
import {
  isModuleAllowedForType,
  type SchoolModuleKey,
} from "@/lib/institution-capabilities";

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

export interface SessionPayload {
  userId: string;
  schoolId: string | null;
  schoolType?: SchoolType | null;
  role: UserRole;
  name: string;
  email: string;
}

export async function createSession(payload: SessionPayload) {
  const token = await new SignJWT({ ...payload })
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
    const { payload } = await jwtVerify(token, getJwtSecret());
    const claims = payload as unknown as SessionPayload;
    if (!claims?.userId) return null;

    const dbUser = await db.orm.public.Users.where({
      id: claims.userId,
    }).first();

    if (!dbUser || !dbUser.isActive) return null;

    let schoolType: SchoolType | null = null;

    if (dbUser.schoolId) {
      const school = await db.orm.public.Schools.where({
        id: dbUser.schoolId,
      }).first();

      if (!school || !school.isActive) return null;
      schoolType = school.schoolType as SchoolType;
    }

    return {
      userId: dbUser.id,
      schoolId: dbUser.schoolId,
      schoolType,
      role: dbUser.role as UserRole,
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
      !isModuleAllowedForType(session.schoolType, requiredModule))
  ) {
    return {
      error: "This module is not available for your institution type",
      status: 403 as const,
      session: null,
    };
  }
  return { error: null, status: 200 as const, session };
}
