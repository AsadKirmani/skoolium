import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth";
import {
  getClientIp,
  checkLoginLockout,
  recordLoginFailure,
  clearLoginFailures,
  checkDistributedRateLimit,
} from "@/lib/rate-limit";

const loginSchema = z
  .object({
    email: z.string().trim().email("Invalid email or password").max(160),
    password: z.string().min(1, "Invalid email or password").max(200),
  })
  .strict();

export async function POST(req: Request) {
  const ip = getClientIp(req);

  // 1. IP-based rate limit: max 15 login attempts per 15 minutes
  const ipLimit = await checkDistributedRateLimit(`login:ip:${ip}`, 15, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSec) },
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  // 2. Per IP + account lockout check
  const lockout = checkLoginLockout(ip, email);
  if (lockout.blocked) {
    return NextResponse.json(
      { error: "Account temporarily locked due to repeated failed attempts. Try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(lockout.retryAfterSec) },
      }
    );
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user || !user.isActive) {
    recordLoginFailure(ip, email);
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    recordLoginFailure(ip, email);
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  clearLoginFailures(ip, email);

  await createSession({
    userId: user.id,
    schoolId: user.schoolId,
    role: user.role,
    name: user.name,
    email: user.email,
  });

  return NextResponse.json({
    ok: true,
    role: user.role,
    redirectTo: user.role === "super_admin" ? "/super-admin/schools" : "/admin",
  });
}