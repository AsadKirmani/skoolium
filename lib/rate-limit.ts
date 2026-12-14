export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

interface WindowEntry {
  count: number;
  resetAt: number;
}

interface LoginMonitorEntry {
  failures: number;
  lastFailureAt: number;
  lockedUntil: number;
}

const MAX_MAP_ENTRIES = 10_000;
const FAILURE_WINDOW_SEC = 30 * 60; // 30 mins
const LOCKOUT_DURATION_SEC = 15 * 60; // 15 mins
const MAX_LOGIN_FAILURES = 5;

const rateBuckets = new Map<string, WindowEntry>();
const loginMonitors = new Map<string, LoginMonitorEntry>();

function sanitizeIp(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  // Accept valid IPv4 or IPv6 characters only, capped at 45 chars
  if (trimmed.length === 0 || trimmed.length > 45) return null;
  if (!/^[0-9a-fA-F:.]+$/.test(trimmed)) return null;
  if (!trimmed.includes(".") && !trimmed.includes(":")) return null;
  return trimmed;
}

function extractLastValidIp(headerValue: string | null): string | null {
  if (!headerValue) return null;
  const hops = headerValue
    .split(",")
    .map((s) => sanitizeIp(s))
    .filter((s): s is string => Boolean(s));
  return hops.length > 0 ? hops[hops.length - 1] : null;
}

function maskEmailForLog(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "invalid-email";
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function cleanupExpired(now: number) {
  if (rateBuckets.size > 5000) {
    for (const [key, entry] of rateBuckets.entries()) {
      if (entry.resetAt <= now) rateBuckets.delete(key);
    }
  }
  while (rateBuckets.size >= MAX_MAP_ENTRIES) {
    const oldestKey = rateBuckets.keys().next().value;
    if (!oldestKey) break;
    rateBuckets.delete(oldestKey);
  }

  if (loginMonitors.size > 5000) {
    for (const [key, entry] of loginMonitors.entries()) {
      if (
        entry.lockedUntil <= now &&
        now - entry.lastFailureAt > FAILURE_WINDOW_SEC * 1000
      ) {
        loginMonitors.delete(key);
      }
    }
  }
  while (loginMonitors.size >= MAX_MAP_ENTRIES) {
    const oldestKey = loginMonitors.keys().next().value;
    if (!oldestKey) break;
    loginMonitors.delete(oldestKey);
  }
}

export function getClientIp(req: Request): string {
  // Only trust CF-Connecting-IP when traffic is guaranteed to arrive via Cloudflare proxy
  if (process.env.TRUST_CLOUDFLARE_HEADERS === "true") {
    const cfIp = sanitizeIp(req.headers.get("cf-connecting-ip"));
    if (cfIp) return cfIp;
  }

  // Vercel overwrites x-vercel-forwarded-for at the edge (can contain multiple comma-separated hops)
  const vercelIp = extractLastValidIp(
    req.headers.get("x-vercel-forwarded-for"),
  );
  if (vercelIp) return vercelIp;

  // Only trust generic forwarded headers when behind a trusted ingress proxy
  const trustProxyHeaders =
    process.env.VERCEL === "1" || process.env.TRUST_PROXY_HEADERS === "true";

  if (trustProxyHeaders) {
    const realIp = sanitizeIp(req.headers.get("x-real-ip"));
    if (realIp) return realIp;

    const forwardedIp = extractLastValidIp(req.headers.get("x-forwarded-for"));
    if (forwardedIp) return forwardedIp;
  }

  return "unknown";
}

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url, token };
}

async function runUpstashPipeline(
  commands: Array<Array<string | number>>,
): Promise<Array<{ result?: unknown; error?: string }> | null> {
  const config = getUpstashConfig();
  if (!config) return null;

  try {
    const res = await fetch(`${config.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });

    if (!res.ok) {
      console.error(`[rate-limit] Upstash HTTP ${res.status}`);
      return null;
    }

    const data = (await res.json()) as Array<{
      result?: unknown;
      error?: string;
    }>;

    const failedCmd = data.find((item) => item?.error);
    if (failedCmd) {
      console.error(`[rate-limit] Redis command error: ${failedCmd.error}`);
      return null;
    }

    return data;
  } catch (err) {
    console.error("[rate-limit] Upstash fetch failed:", err);
    return null;
  }
}

export async function checkDistributedRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const config = getUpstashConfig();
  if (!config) {
    return checkRateLimit(key, limit, windowMs);
  }

  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
  const redisKey = `rl:${key.slice(0, 160)}`;

  const data = await runUpstashPipeline([
    ["INCR", redisKey],
    ["EXPIRE", redisKey, windowSec, "NX"],
    ["TTL", redisKey],
  ]);

  if (!data) {
    return checkRateLimit(key, limit, windowMs);
  }

  const count = Number(data[0]?.result ?? 1);
  let ttl = Number(data[2]?.result ?? windowSec);

  // Safety net: ensure TTL exists if NX missed
  if (ttl < 0) {
    await runUpstashPipeline([["EXPIRE", redisKey, windowSec]]);
    ttl = windowSec;
  }

  if (count > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, ttl),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - count),
    retryAfterSec: Math.max(1, ttl),
  };
}

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  cleanupExpired(now);

  const safeKey = bucketKey.slice(0, 160);
  const existing = rateBuckets.get(safeKey);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(safeKey, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSec: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

function buildLoginKeys(ip: string, email: string) {
  const normalizedEmail = email.toLowerCase().trim().slice(0, 120) || "unknown";
  const base = `${ip}:${normalizedEmail}`.slice(0, 150);
  return {
    normalizedEmail,
    memoryKey: base,
    failKey: `login:fail:${base}`,
    lockKey: `login:lock:${base}`,
  };
}

export async function checkLoginLockout(
  ip: string,
  email: string,
): Promise<{
  blocked: boolean;
  retryAfterSec: number;
}> {
  const { memoryKey, lockKey } = buildLoginKeys(ip, email);

  const data = await runUpstashPipeline([["TTL", lockKey]]);
  if (data) {
    const ttl = Number(data[0]?.result ?? -2);
    if (ttl > 0) {
      return { blocked: true, retryAfterSec: ttl };
    }
    return { blocked: false, retryAfterSec: 0 };
  }

  const now = Date.now();
  const entry = loginMonitors.get(memoryKey);
  if (!entry || entry.lockedUntil <= now) {
    return { blocked: false, retryAfterSec: 0 };
  }

  return {
    blocked: true,
    retryAfterSec: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)),
  };
}

export async function recordLoginFailure(
  ip: string,
  email: string,
): Promise<void> {
  const { normalizedEmail, memoryKey, failKey, lockKey } = buildLoginKeys(
    ip,
    email,
  );

  const data = await runUpstashPipeline([
    ["INCR", failKey],
    ["EXPIRE", failKey, FAILURE_WINDOW_SEC],
  ]);

  if (data) {
    const streak = Number(data[0]?.result ?? 1);
    const shouldLock = streak >= MAX_LOGIN_FAILURES;

    if (shouldLock) {
      await runUpstashPipeline([
        ["SET", lockKey, "1", "EX", LOCKOUT_DURATION_SEC],
      ]);
    }

    if (streak >= 3) {
      console.warn(
        `[auth-monitor] Repeated failed login attempt | ip=${ip} | email=${maskEmailForLog(normalizedEmail)} | failures=${streak}${
          shouldLock ? " | locked=15m" : ""
        }`,
      );
    }
    return;
  }

  // Fallback: in-memory tracking
  const now = Date.now();
  cleanupExpired(now);

  const current = loginMonitors.get(memoryKey) ?? {
    failures: 0,
    lastFailureAt: now,
    lockedUntil: 0,
  };

  const streak =
    now - current.lastFailureAt > FAILURE_WINDOW_SEC * 1000
      ? 1
      : current.failures + 1;

  const lockedUntil =
    streak >= MAX_LOGIN_FAILURES
      ? now + LOCKOUT_DURATION_SEC * 1000
      : current.lockedUntil;

  loginMonitors.set(memoryKey, {
    failures: streak,
    lastFailureAt: now,
    lockedUntil,
  });

  if (streak >= 3) {
    console.warn(
      `[auth-monitor] Repeated failed login attempt | ip=${ip} | email=${maskEmailForLog(normalizedEmail)} | failures=${streak}${
        lockedUntil > now ? " | locked=15m" : ""
      }`,
    );
  }
}

export async function clearLoginFailures(
  ip: string,
  email: string,
): Promise<void> {
  const { memoryKey, failKey, lockKey } = buildLoginKeys(ip, email);

  await runUpstashPipeline([["DEL", failKey, lockKey]]);
  loginMonitors.delete(memoryKey);
}
