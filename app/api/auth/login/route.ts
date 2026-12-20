import crypto from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";
import { createSession, type UserRole } from "@/lib/auth";
import {
  checkDistributedRateLimit,
  checkLoginLockout,
  clearLoginFailures,
  getClientIp,
  recordLoginFailure,
} from "@/lib/rate-limit";
import { resolveHostContext } from "@/lib/tenant";
import { controlDb } from "@/lib/prisma/resolver";

// Precomputed valid bcrypt hash (cost 12) to equalize response timing when user is not found
const DUMMY_PASSWORD_HASH =
  "$2b$12$CwTycUXWue0Thq9StjUM0uJ8.6d/5.7g7N6C9c1z9a8K4u2v5w6xK";

const loginSchema = z
  .object({
    email: z.string().trim().email("Invalid email or password").max(160),
    password: z.string().min(1, "Invalid email or password").max(200),
  })
  .strict();

function hashEmailKey(email: string): string {
  return crypto.createHash("sha256").update(email).digest("hex").slice(0, 32);
}

export async function POST(req: Request) {
  const ip = getClientIp(req);

  // 1. IP-based rate limit: max 15 login attempts per 15 minutes
  const ipLimit = await checkDistributedRateLimit(
    `login:ip:${ip}`,
    15,
    15 * 60 * 1000,
  );
  if (!ipLimit.allowed) {
    return jsonError("Too many login attempts. Please try again later.", 429, {
      "Retry-After": String(ipLimit.retryAfterSec),
    });
  }
  const hostCtx = await resolveHostContext(req);
  if (hostCtx.kind === "unknown") {
    return jsonError("Institution not found", 404);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = loginSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError("Invalid email or password", 400);
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  // 2. Per IP + account lockout & distributed per-account rate limit
  const lockout = await checkLoginLockout(ip, email);
  if (lockout.blocked) {
    return jsonError("Too many login attempts. Please try again later.", 429, {
      "Retry-After": String(lockout.retryAfterSec),
    });
  }

  const acctLimit = await checkDistributedRateLimit(
    `login:acct:${hashEmailKey(email)}`,
    12,
    15 * 60 * 1000,
  );
  if (!acctLimit.allowed) {
    return jsonError(
      "Too many login attempts for this account. Try again later.",
      429,
      { "Retry-After": String(acctLimit.retryAfterSec) },
    );
  }

  const user = await controlDb.orm.public.Users.select(
    "id",
    "schoolId",
    "role",
    "name",
    "email",
    "passwordHash",
    "isActive",
  )
    .where({ email })
    .first();

  if (!user || !user.isActive) {
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH).catch(() => {});
    await recordLoginFailure(ip, email);
    return jsonError("Invalid email or password", 401);
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    await recordLoginFailure(ip, email);
    return jsonError("Invalid email or password", 401);
  }

  const role = user.role as UserRole;
  // Custom domain / subdomain par sirf usi school ka staff login kar sakta hai
  if (hostCtx.kind === "tenant") {
    if (role === "super_admin" || user.schoolId !== hostCtx.school.id) {
      await recordLoginFailure(ip, email);
      return jsonError("Invalid email or password", 401);
    }
  }

  // Enforce strict role <-> tenant boundary and active tenant check
  if (role === "super_admin" && user.schoolId !== null) {
    return jsonError("Invalid account configuration", 403);
  }

  if (role !== "super_admin") {
    if (!user.schoolId) {
      return jsonError("Invalid account configuration", 403);
    }

    const school = await controlDb.orm.public.Schools.select("id", "isActive")
      .where({ id: user.schoolId })
      .first();

    if (!school || !school.isActive) {
      return jsonError(
        "Institution account is inactive. Contact support.",
        403,
      );
    }
  }

  await clearLoginFailures(ip, email);

  await createSession({
    userId: user.id,
    schoolId: user.schoolId,
    role,
    name: user.name,
    email: user.email,
  });

  return jsonOk({
    ok: true,
    role,
    redirectTo: role === "super_admin" ? "/super-admin" : "/admin",
  });
}
