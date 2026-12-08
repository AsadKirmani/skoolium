import crypto from "crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/prisma/db";
import { createSession, type UserRole } from "@/lib/auth";
import {
  getClientIp,
  checkLoginLockout,
  recordLoginFailure,
  clearLoginFailures,
  checkDistributedRateLimit,
} from "@/lib/rate-limit";

// Precomputed valid bcrypt hash (cost 12) to equalize response timing when user is not found
const DUMMY_PASSWORD_HASH =
  "$2b$12$CwTycUXWue0Thq9StjUM0uJ8.6d/5.7g7N6C9c1z9a8K4u2v5w6xK";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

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
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(ipLimit.retryAfterSec),
          ...NO_STORE_HEADERS,
        },
      },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = loginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  // 2. Per IP + account lockout & distributed per-account rate limit
  const lockout = checkLoginLockout(ip, email);
  if (lockout.blocked) {
    return NextResponse.json(
      {
        error:
          "Too many login attempts. Please try again later.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(lockout.retryAfterSec),
          ...NO_STORE_HEADERS,
        },
      },
    );
  }

  const acctLimit = await checkDistributedRateLimit(
    `login:acct:${hashEmailKey(email)}`,
    12,
    15 * 60 * 1000,
  );
  if (!acctLimit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts for this account. Try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(acctLimit.retryAfterSec),
          ...NO_STORE_HEADERS,
        },
      },
    );
  }

  const user = await db.orm.public.Users.select(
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
    recordLoginFailure(ip, email);
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    recordLoginFailure(ip, email);
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const role = user.role as UserRole;

  // Enforce strict role <-> tenant boundary and active tenant check
  if (role === "super_admin" && user.schoolId !== null) {
    return NextResponse.json(
      { error: "Invalid account configuration" },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  if (role !== "super_admin") {
    if (!user.schoolId) {
      return NextResponse.json(
        { error: "Invalid account configuration" },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    const school = await db.orm.public.Schools.select("id", "isActive")
      .where({ id: user.schoolId })
      .first();

    if (!school || !school.isActive) {
      return NextResponse.json(
        { error: "Institution account is inactive. Contact support." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }
  }

  clearLoginFailures(ip, email);

  await createSession({
    userId: user.id,
    schoolId: user.schoolId,
    role,
    name: user.name,
    email: user.email,
  });

  return NextResponse.json(
    {
      ok: true,
      role,
      redirectTo: role === "super_admin" ? "/super-admin" : "/admin",
    },
    { headers: NO_STORE_HEADERS },
  );
}
