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

function isValidIpv4(val: string): boolean {
  const parts = val.split(".");
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith("0")) return false;
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

function isValidIpv6(val: string): boolean {
  if (!/^[0-9a-fA-F:.]+$/.test(val) || !val.includes(":")) return false;

  let candidate = val;
  if (val.includes(".")) {
    const lastColon = val.lastIndexOf(":");
    const ipv4Tail = val.slice(lastColon + 1);
    if (!isValidIpv4(ipv4Tail)) return false;
    candidate = `${val.slice(0, lastColon)}:0:0`;
  }

  const doubleColonParts = candidate.split("::");
  if (doubleColonParts.length > 2) return false;

  const left = doubleColonParts[0] ? doubleColonParts[0].split(":") : [];
  const right =
    doubleColonParts.length === 2 && doubleColonParts[1]
      ? doubleColonParts[1].split(":")
      : [];

  const groups = [...left, ...right];
  if (!groups.every((g) => /^[0-9a-fA-F]{1,4}$/.test(g))) return false;

  if (doubleColonParts.length === 1) {
    return groups.length === 8;
  }
  return groups.length < 8;
}

function sanitizeIp(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > 45) return null;
  return isValidIpv4(trimmed) || isValidIpv6(trimmed) ? trimmed : null;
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

  // Only trust proxy-injected headers when behind Vercel or a trusted ingress proxy
  const trustProxyHeaders =
    process.env.VERCEL === "1" || process.env.TRUST_PROXY_HEADERS === "true";

  if (trustProxyHeaders) {
    const vercelIp = extractLastValidIp(
      req.headers.get("x-vercel-forwarded-for"),
    );
    if (vercelIp) return vercelIp;

    const realIp = sanitizeIp(req.headers.get("x-real-ip"));
    if (realIp) return realIp;

    const forwardedIp = extractLastValidIp(req.headers.get("x-forwarded-for"));
    if (forwardedIp) return forwardedIp;
  }

  return "unknown";
}

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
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

    const data: unknown = await res.json();
    if (!Array.isArray(data)) {
      console.error("[rate-limit] Upstash returned non-array payload");
      return null;
    }

    const failedCmd = data.find(
      (item): item is { error: string } =>
        Boolean(item) &&
        typeof item === "object" &&
        "error" in item &&
        Boolean(item.error),
    );
    if (failedCmd) {
      console.error(`[rate-limit] Redis command error: ${failedCmd.error}`);
      return null;
    }

    return data as Array<{ result?: unknown; error?: string }>;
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
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
  if (limit <= 0) {
    return { allowed: false, remaining: 0, retryAfterSec: windowSec };
  }

  const config = getUpstashConfig();
  if (!config) {
    return checkRateLimit(key, limit, windowMs);
  }

  const redisKey = `rl:${key.slice(0, 160)}`;

  const data = await runUpstashPipeline([
    ["INCR", redisKey],
    ["EXPIRE", redisKey, windowSec, "NX"],
    ["TTL", redisKey],
  ]);

  if (!data) {
    return checkRateLimit(key, limit, windowMs);
  }

  const rawCount = Number(data[0]?.result);
  if (!Number.isFinite(rawCount)) {
    return checkRateLimit(key, limit, windowMs);
  }

  let ttl = Number(data[2]?.result ?? windowSec);
  if (!Number.isFinite(ttl) || ttl < 0) {
    await runUpstashPipeline([["EXPIRE", redisKey, windowSec]]);
    ttl = windowSec;
  }

  if (rawCount > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil(ttl)),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - rawCount),
    retryAfterSec: Math.max(1, Math.ceil(ttl)),
  };
}

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
): RateLimitResult {
  const safeWindowMs = Math.max(1, windowMs);
  if (maxRequests <= 0) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil(safeWindowMs / 1000)),
    };
  }

  const now = Date.now();
  cleanupExpired(now);

  const safeKey = bucketKey.slice(0, 160);
  const existing = rateBuckets.get(safeKey);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(safeKey, { count: 1, resetAt: now + safeWindowMs });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSec: Math.max(1, Math.ceil(safeWindowMs / 1000)),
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
  const base = `${ip}:${normalizedEmail}`.slice(0, 180);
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
    if (Number.isFinite(ttl) && ttl > 0) {
      return { blocked: true, retryAfterSec: Math.ceil(ttl) };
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
    const shouldLock = Number.isFinite(streak) && streak >= MAX_LOGIN_FAILURES;

    if (shouldLock) {
      await runUpstashPipeline([
        ["SET", lockKey, "1", "EX", LOCKOUT_DURATION_SEC],
      ]);
    }

    if (Number.isFinite(streak) && streak >= 3) {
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
