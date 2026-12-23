import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ENV_KEYS = [
  "TRUST_CLOUDFLARE_HEADERS",
  "VERCEL",
  "TRUST_PROXY_HEADERS",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
] as const;

async function loadRateLimit(env?: Record<string, string | undefined>) {
  vi.resetModules();
  for (const key of ENV_KEYS) {
    delete process.env[key];
  }
  if (env) {
    for (const [key, value] of Object.entries(env)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        vi.stubEnv(key, value);
      }
    }
  }
  return import("@/lib/rate-limit");
}

function makeUpstashResponse(
  results: Array<{ result?: unknown; error?: string }>,
  status = 200,
) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(results),
  } as unknown as Response;
}

describe("lib/rate-limit", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-23T10:00:00.000Z"));
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("getClientIp ignores untrusted proxy headers and validates IPv4/IPv6 strictly", async () => {
    const untrusted = await loadRateLimit();
    const spoofed = new Request("https://skoolium.in/api/login", {
      headers: {
        "cf-connecting-ip": "203.0.113.1",
        "x-vercel-forwarded-for": "203.0.113.2",
        "x-real-ip": "203.0.113.3",
        "x-forwarded-for": "203.0.113.4",
      },
    });
    expect(untrusted.getClientIp(spoofed)).toBe("unknown");

    const cf = await loadRateLimit({ TRUST_CLOUDFLARE_HEADERS: "true" });
    expect(
      cf.getClientIp(
        new Request("https://skoolium.in", {
          headers: { "cf-connecting-ip": "203.0.113.10" },
        }),
      ),
    ).toBe("203.0.113.10");
    expect(
      cf.getClientIp(
        new Request("https://skoolium.in", {
          headers: { "cf-connecting-ip": "999.999.999.999" },
        }),
      ),
    ).toBe("unknown");

    const vercel = await loadRateLimit({ VERCEL: "1" });
    expect(
      vercel.getClientIp(
        new Request("https://skoolium.in", {
          headers: {
            "x-vercel-forwarded-for": "203.0.113.1, 198.51.100.5, ...",
          },
        }),
      ),
    ).toBe("198.51.100.5");

    const proxied = await loadRateLimit({ TRUST_PROXY_HEADERS: "true" });
    expect(
      proxied.getClientIp(
        new Request("https://skoolium.in", {
          headers: { "x-real-ip": "2001:db8::1" },
        }),
      ),
    ).toBe("2001:db8::1");
    expect(
      proxied.getClientIp(
        new Request("https://skoolium.in", {
          headers: { "x-forwarded-for": "::ffff:192.0.2.1" },
        }),
      ),
    ).toBe("::ffff:192.0.2.1");

    for (const invalidIp of [
      "...",
      ":::",
      "999.999.999.999",
      "01.02.03.04",
      "2001:db8:::1",
      "1.2.3",
      "not-an-ip",
      "a".repeat(46),
    ]) {
      expect(
        proxied.getClientIp(
          new Request("https://skoolium.in", {
            headers: { "x-real-ip": invalidIp },
          }),
        ),
      ).toBe("unknown");
    }
  });

  it("checkRateLimit enforces maxRequests, window reset, and non-positive limits", async () => {
    const { checkRateLimit } = await loadRateLimit();

    expect(checkRateLimit("zero", 0, 10_000)).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSec: 10,
    });

    expect(checkRateLimit("ip:1", 2, 10_000)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSec: 10,
    });
    expect(checkRateLimit("ip:1", 2, 10_000)).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSec: 10,
    });
    expect(checkRateLimit("ip:1", 2, 10_000)).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSec: 10,
    });

    // Separate bucket stays unaffected
    expect(checkRateLimit("ip:2", 2, 10_000).allowed).toBe(true);

    // Advances past the 10s window -> resets bucket
    vi.advanceTimersByTime(10_001);
    expect(checkRateLimit("ip:1", 2, 10_000)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSec: 10,
    });
  });

  it("checkDistributedRateLimit handles trailing slashes, TTL repair, limits, and Upstash fallbacks", async () => {
    const { checkDistributedRateLimit } = await loadRateLimit({
      UPSTASH_REDIS_REST_URL: "https://redis.upstash.io///",
      UPSTASH_REDIS_REST_TOKEN: "tok-123",
    });

    // limit <= 0 short-circuits without network call
    expect(await checkDistributedRateLimit("k0", 0, 60_000)).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSec: 60,
    });
    expect(fetchMock).not.toHaveBeenCalled();

    // Allowed request against stripped URL
    fetchMock.mockResolvedValueOnce(
      makeUpstashResponse([{ result: 1 }, { result: 1 }, { result: 59 }]),
    );
    expect(await checkDistributedRateLimit("k1", 3, 60_000)).toEqual({
      allowed: true,
      remaining: 2,
      retryAfterSec: 59,
    });
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://redis.upstash.io/pipeline",
    );

    // Missing TTL (-1) triggers safety-net EXPIRE call
    fetchMock.mockResolvedValueOnce(
      makeUpstashResponse([{ result: 4 }, { result: 0 }, { result: -1 }]),
    );
    fetchMock.mockResolvedValueOnce(makeUpstashResponse([{ result: 1 }]));
    expect(await checkDistributedRateLimit("k2", 3, 60_000)).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSec: 60,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);

    // HTTP 500, Redis error, and non-array JSON fall back to in-memory limiter
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(makeUpstashResponse([], 500));
    expect((await checkDistributedRateLimit("fallback-key", 1, 10_000)).allowed).toBe(true);

    fetchMock.mockResolvedValueOnce(
      makeUpstashResponse([{ error: "WRONGTYPE" }]),
    );
    expect((await checkDistributedRateLimit("fallback-key", 1, 10_000)).allowed).toBe(false);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({ not: "an-array" }),
    } as unknown as Response);
    expect((await checkDistributedRateLimit("fallback-key-2", 1, 10_000)).allowed).toBe(true);
    expect(errorSpy).toHaveBeenCalledTimes(3);
  });

  it("tracks in-memory login lockout, masks emails in warnings, expires locks, and clears failures", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { checkLoginLockout, clearLoginFailures, recordLoginFailure } =
      await loadRateLimit();

    for (let i = 0; i < 4; i++) {
      await recordLoginFailure("203.0.113.9", "  Admin@School.IN ");
    }
    expect(await checkLoginLockout("203.0.113.9", "admin@school.in")).toEqual({
      blocked: false,
      retryAfterSec: 0,
    });

    // 5th failure locks out for 15 mins and logs masked email
    await recordLoginFailure("203.0.113.9", "admin@school.in");
    expect(await checkLoginLockout("203.0.113.9", "admin@school.in")).toEqual({
      blocked: true,
      retryAfterSec: 15 * 60,
    });
    expect(warnSpy).toHaveBeenCalledTimes(3);
    const lastWarn = String(warnSpy.mock.calls[2][0]);
    expect(lastWarn).toContain("ad***@school.in");
    expect(lastWarn).not.toContain("admin@school.in");
    expect(lastWarn).toContain("locked=15m");

    // Lock expires after 15 mins
    vi.advanceTimersByTime(15 * 60 * 1000);
    expect(await checkLoginLockout("203.0.113.9", "admin@school.in")).toEqual({
      blocked: false,
      retryAfterSec: 0,
    });

    // Streak resets after 30 mins of inactivity
    await recordLoginFailure("198.51.100.7", "user@school.in");
    vi.advanceTimersByTime(30 * 60 * 1000 + 1);
    await recordLoginFailure("198.51.100.7", "user@school.in");
    expect(await checkLoginLockout("198.51.100.7", "user@school.in")).toEqual({
      blocked: false,
      retryAfterSec: 0,
    });

    // Clear removes active lock immediately
    for (let i = 0; i < 5; i++) {
      await recordLoginFailure("198.51.100.8", "staff@school.in");
    }
    expect((await checkLoginLockout("198.51.100.8", "staff@school.in")).blocked).toBe(true);
    await clearLoginFailures("198.51.100.8", "staff@school.in");
    expect(await checkLoginLockout("198.51.100.8", "staff@school.in")).toEqual({
      blocked: false,
      retryAfterSec: 0,
    });
  });

  it("uses Upstash Redis commands for distributed login lockout", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { checkLoginLockout, clearLoginFailures, recordLoginFailure } =
      await loadRateLimit({
        UPSTASH_REDIS_REST_URL: "https://redis.upstash.io",
        UPSTASH_REDIS_REST_TOKEN: "tok-123",
      });

    // 5th failure triggers lock SET
    fetchMock.mockResolvedValueOnce(
      makeUpstashResponse([{ result: 5 }, { result: 1 }]),
    );
    fetchMock.mockResolvedValueOnce(makeUpstashResponse([{ result: "OK" }]));
    await recordLoginFailure("203.0.113.9", "boss@school.in");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(warnSpy).toHaveBeenCalledTimes(1);

    // TTL > 0 reports blocked
    fetchMock.mockResolvedValueOnce(makeUpstashResponse([{ result: 420 }]));
    expect(await checkLoginLockout("203.0.113.9", "boss@school.in")).toEqual({
      blocked: true,
      retryAfterSec: 420,
    });

    // clearLoginFailures sends DEL
    fetchMock.mockResolvedValueOnce(makeUpstashResponse([{ result: 2 }]));
    await clearLoginFailures("203.0.113.9", "boss@school.in");
    const delBody = JSON.parse(String(fetchMock.mock.calls[3][1]?.body));
    expect(delBody[0][0]).toBe("DEL");
  });
});