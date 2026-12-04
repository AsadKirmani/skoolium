import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, schools } from "@/db/schema";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;

  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.trim().length < 32) {
      throw new Error(
        "CRITICAL: JWT_SECRET must be set and at least 32 characters in production."
      );
    }
  }

  return new TextEncoder().encode(
    secret && secret.trim().length > 0
      ? secret.trim()
      : "dev-only-secret-change-in-prod"
  );
}
const COOKIE_NAME = "school_cms_session";

export type UserRole = "super_admin" | "school_admin" | "clerk" | "counselor";

export interface SessionPayload {
  userId: string;
  schoolId: string | null;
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

    // Live DB check: user active hai ya nahi
    const [dbUser] = await db
      .select({
        id: users.id,
        schoolId: users.schoolId,
        role: users.role,
        name: users.name,
        email: users.email,
        isActive: users.isActive,
      })
      .from(users)
      .where(eq(users.id, claims.userId))
      .limit(1);

    if (!dbUser || !dbUser.isActive) return null;

    // Agar school-scoped user hai toh school bhi active hona chahiye
    if (dbUser.schoolId) {
      const [school] = await db
        .select({ isActive: schools.isActive })
        .from(schools)
        .where(eq(schools.id, dbUser.schoolId))
        .limit(1);

      if (!school || !school.isActive) return null;
    }

    return {
      userId: dbUser.id,
      schoolId: dbUser.schoolId,
      role: dbUser.role,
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

export async function requireSchoolAuth(allowedRoles?: UserRole[]) {
  const session = await getSession();
  if (!session) {
    return { error: "Unauthorized", status: 401 as const, session: null };
  }
  if (!session.schoolId) {
    return { error: "School context missing", status: 403 as const, session: null };
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return { error: "Forbidden for your role", status: 403 as const, session: null };
  }
  return { error: null, status: 200 as const, session };
}