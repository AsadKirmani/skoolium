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

const rateBuckets = new Map<string, WindowEntry>();
const loginMonitors = new Map<string, LoginMonitorEntry>();

function cleanupExpired(now: number) {
  if (rateBuckets.size > 5000) {
    for (const [key, entry] of rateBuckets.entries()) {
      if (entry.resetAt <= now) rateBuckets.delete(key);
    }
  }
  if (loginMonitors.size > 5000) {
    for (const [key, entry] of loginMonitors.entries()) {
      if (
        entry.lockedUntil <= now &&
        now - entry.lastFailureAt > 24 * 60 * 60 * 1000
      ) {
        loginMonitors.delete(key);
      }
    }
  }
}

export function getClientIp(req: Request): string {
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();

  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (hops.length > 0) return hops[hops.length - 1];
  }

  return "unknown";
}
export async function checkDistributedRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return checkRateLimit(key, limit, windowMs);
  }

  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
  const redisKey = `rl:${key}`;

  try {
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["EXPIRE", redisKey, windowSec, "NX"],
        ["TTL", redisKey],
      ]),
    });

    if (!res.ok) {
      console.error(`[rate-limit] Upstash HTTP ${res.status}`);
      return checkRateLimit(key, limit, windowMs);
    }

    const data = (await res.json()) as Array<{
      result?: number;
      error?: string;
    }>;

    const failedCmd = data.find((item) => item?.error);
    if (failedCmd) {
      console.error(`[rate-limit] Redis command error: ${failedCmd.error}`);
      return checkRateLimit(key, limit, windowMs);
    }

    const count = Number(data[0]?.result ?? 1);
    let ttl = Number(data[2]?.result ?? windowSec);

    // Safety net: agar key par expiry missing ho (ttl === -1), toh expiry set karo
    if (ttl < 0) {
      await fetch(
        `${url}/EXPIRE/${encodeURIComponent(redisKey)}/${windowSec}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        },
      ).catch(() => {});
      ttl = windowSec;
    }

    if (count > limit) {
      return { allowed: false, retryAfterSec: Math.max(1, ttl) };
    }

    return { allowed: true, retryAfterSec: 0 };
  } catch (err) {
    console.error("[rate-limit] Upstash fetch failed:", err);
    return checkRateLimit(key, limit, windowMs);
  }
}

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  cleanupExpired(now);

  const existing = rateBuckets.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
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

export function checkLoginLockout(
  ip: string,
  email: string,
): {
  blocked: boolean;
  retryAfterSec: number;
} {
  const now = Date.now();
  const key = `${ip}:${email.toLowerCase().trim()}`;
  const entry = loginMonitors.get(key);

  if (!entry || entry.lockedUntil <= now) {
    return { blocked: false, retryAfterSec: 0 };
  }

  return {
    blocked: true,
    retryAfterSec: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)),
  };
}

export function recordLoginFailure(ip: string, email: string): void {
  const now = Date.now();
  const normalizedEmail = email.toLowerCase().trim() || "unknown";
  const key = `${ip}:${normalizedEmail}`;

  const current = loginMonitors.get(key) ?? {
    failures: 0,
    lastFailureAt: now,
    lockedUntil: 0,
  };

  // Reset streak if last failure was > 30 mins ago
  const streak =
    now - current.lastFailureAt > 30 * 60 * 1000 ? 1 : current.failures + 1;

  // Lock for 15 mins after 5 consecutive failures
  const lockedUntil = streak >= 5 ? now + 15 * 60 * 1000 : current.lockedUntil;

  loginMonitors.set(key, {
    failures: streak,
    lastFailureAt: now,
    lockedUntil,
  });

  if (streak >= 3) {
    console.warn(
      `[auth-monitor] Repeated failed login attempt | ip=${ip} | email=${normalizedEmail} | failures=${streak}${
        lockedUntil > now ? " | locked=15m" : ""
      }`,
    );
  }
}

export function clearLoginFailures(ip: string, email: string): void {
  const key = `${ip}:${email.toLowerCase().trim()}`;
  loginMonitors.delete(key);
}
