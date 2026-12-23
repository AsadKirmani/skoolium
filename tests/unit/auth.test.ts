// @vitest-environment node
import { SignJWT, jwtVerify } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const TEST_SECRET =
  "skoolium-test-jwt-secret-key-with-at-least-thirty-two-characters";
const COOKIE_NAME = "school_cms_session";

const hoisted = vi.hoisted(() => {
  const cookieJar = new Map<string, string>();
  const cookieStore = {
    get: vi.fn((name: string) => {
      const value = cookieJar.get(name);
      return value !== undefined ? { name, value } : undefined;
    }),
    set: vi.fn<
      (name: string, value: string, options?: Record<string, unknown>) => void
    >((name, value) => {
      cookieJar.set(name, value);
    }),
    delete: vi.fn((name: string) => {
      cookieJar.delete(name);
    }),
  };

  const userFirstMock = vi.fn();
  const schoolFirstMock = vi.fn();
  const resolveHostContextMock = vi.fn();

  return {
    cookieJar,
    cookieStore,
    userFirstMock,
    schoolFirstMock,
    resolveHostContextMock,
  };
});

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => hoisted.cookieStore),
}));

vi.mock("@/lib/tenant", () => ({
  resolveHostContext: hoisted.resolveHostContextMock,
}));

vi.mock("@/lib/prisma/resolver", () => ({
  controlDb: {
    orm: {
      public: {
        Users: {
          select: vi.fn(() => ({
            where: vi.fn(() => ({ first: hoisted.userFirstMock })),
          })),
        },
        Schools: {
          select: vi.fn(() => ({
            where: vi.fn(() => ({ first: hoisted.schoolFirstMock })),
          })),
        },
      },
    },
  },
}));

import {
  clearSession,
  createSession,
  getSession,
  requireSchoolAuth,
} from "@/lib/auth";

async function signTestJwt(
  claims: Record<string, unknown>,
  options?: { secret?: string; alg?: string; exp?: string | number },
) {
  const key = new TextEncoder().encode(options?.secret ?? TEST_SECRET);
  return new SignJWT(claims)
    .setProtectedHeader({ alg: options?.alg ?? "HS256" })
    .setIssuedAt()
    .setExpirationTime(options?.exp ?? "7d")
    .sign(key);
}

const ACTIVE_USER = {
  id: "user-1",
  schoolId: "school-1",
  role: "school_admin",
  name: "Anita Sharma",
  email: "anita@school.in",
  isActive: true,
};

const ACTIVE_SCHOOL = {
  id: "school-1",
  schoolType: "preschool",
  isActive: true,
  provisioningStatus: "active",
  enabledModules: {
    programs: false,
    tcVerification: true,
    achievements: true,
    marquee: true,
  },
};

describe("lib/auth", () => {
  beforeEach(() => {
    vi.stubEnv("JWT_SECRET", TEST_SECRET);
    vi.stubEnv("NODE_ENV", "test");
    hoisted.cookieJar.clear();
    hoisted.cookieStore.get.mockClear();
    hoisted.cookieStore.set.mockClear();
    hoisted.cookieStore.delete.mockClear();
    hoisted.userFirstMock.mockReset();
    hoisted.schoolFirstMock.mockReset();
    hoisted.resolveHostContextMock.mockReset();
    hoisted.resolveHostContextMock.mockResolvedValue({ kind: "platform" });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("createSession signs minimal HS256 JWT and sets secure cookie flags by environment", async () => {
    await createSession({
      userId: "user-1",
      schoolId: "school-1",
      role: "school_admin",
      name: "Anita Sharma",
      email: "anita@school.in",
    });

    expect(hoisted.cookieStore.set).toHaveBeenCalledWith(
      COOKIE_NAME,
      expect.any(String),
      expect.objectContaining({
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      }),
    );

    const token = hoisted.cookieJar.get(COOKIE_NAME)!;
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(TEST_SECRET),
      { algorithms: ["HS256"] },
    );
    expect(payload.userId).toBe("user-1");
    expect(payload.schoolId).toBe("school-1");
    expect(payload.role).toBe("school_admin");
    expect("email" in payload).toBe(false);
    expect("name" in payload).toBe(false);

    vi.stubEnv("NODE_ENV", "production");
    await createSession({
      userId: "user-1",
      schoolId: "school-1",
      role: "school_admin",
      name: "Anita Sharma",
      email: "anita@school.in",
    });
    expect(hoisted.cookieStore.set.mock.calls[1][2]).toEqual(
      expect.objectContaining({ secure: true }),
    );
  });

  it("rejects missing or short JWT_SECRET in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("JWT_SECRET", "too-short-secret");

    await expect(
      createSession({
        userId: "user-1",
        schoolId: null,
        role: "super_admin",
        name: "Platform Admin",
        email: "admin@skoolium.in",
      }),
    ).rejects.toThrow(
      "CRITICAL: JWT_SECRET must be set and at least 32 characters in production.",
    );

    hoisted.cookieJar.set(COOKIE_NAME, "any.token.value");
    expect(await getSession()).toBeNull();
  });

  it("getSession rejects missing, malformed, wrong-secret, wrong-alg, and expired tokens", async () => {
    expect(await getSession()).toBeNull();

    hoisted.cookieJar.set(COOKIE_NAME, "not-a-jwt");
    expect(await getSession()).toBeNull();

    hoisted.cookieJar.set(
      COOKIE_NAME,
      await signTestJwt(
        { userId: "user-1", schoolId: "school-1" },
        { secret: "different-secret-that-is-also-over-thirty-two-chars" },
      ),
    );
    expect(await getSession()).toBeNull();

    hoisted.cookieJar.set(
      COOKIE_NAME,
      await signTestJwt(
        { userId: "user-1", schoolId: "school-1" },
        { alg: "HS384" },
      ),
    );
    expect(await getSession()).toBeNull();

    hoisted.cookieJar.set(
      COOKIE_NAME,
      await signTestJwt(
        { userId: "user-1", schoolId: "school-1" },
        { exp: Math.floor(Date.now() / 1000) - 60 },
      ),
    );
    expect(await getSession()).toBeNull();

    hoisted.cookieJar.set(
      COOKIE_NAME,
      await signTestJwt({ schoolId: "school-1" }),
    );
    expect(await getSession()).toBeNull();
  });

  it("getSession enforces DB active status, valid role, stale schoolId invalidation, and host boundaries", async () => {
    const token = await signTestJwt({
      userId: "user-1",
      schoolId: "school-1",
      role: "school_admin",
    });
    hoisted.cookieJar.set(COOKIE_NAME, token);

    // Inactive user
    hoisted.userFirstMock.mockResolvedValueOnce({
      ...ACTIVE_USER,
      isActive: false,
    });
    expect(await getSession()).toBeNull();

    // Unknown DB role
    hoisted.userFirstMock.mockResolvedValueOnce({
      ...ACTIVE_USER,
      role: "owner",
    });
    expect(await getSession()).toBeNull();

    // Stale JWT schoolId mismatch
    hoisted.userFirstMock.mockResolvedValueOnce({
      ...ACTIVE_USER,
      schoolId: "school-2",
    });
    expect(await getSession()).toBeNull();

    // Role <-> tenant boundary violations
    hoisted.cookieJar.set(
      COOKIE_NAME,
      await signTestJwt({ userId: "user-1", schoolId: "school-1" }),
    );
    hoisted.userFirstMock.mockResolvedValueOnce({
      ...ACTIVE_USER,
      role: "super_admin",
      schoolId: "school-1",
    });
    expect(await getSession()).toBeNull();

    hoisted.cookieJar.set(
      COOKIE_NAME,
      await signTestJwt({ userId: "user-1", schoolId: null }),
    );
    hoisted.userFirstMock.mockResolvedValueOnce({
      ...ACTIVE_USER,
      role: "school_admin",
      schoolId: null,
    });
    expect(await getSession()).toBeNull();

    // Unknown host
    hoisted.cookieJar.set(COOKIE_NAME, token);
    hoisted.userFirstMock.mockResolvedValueOnce(ACTIVE_USER);
    hoisted.resolveHostContextMock.mockResolvedValueOnce({ kind: "unknown" });
    expect(await getSession()).toBeNull();

    // Cross-tenant access on tenant host
    hoisted.userFirstMock.mockResolvedValueOnce(ACTIVE_USER);
    hoisted.resolveHostContextMock.mockResolvedValueOnce({
      kind: "tenant",
      school: { id: "school-other", slug: "other" },
    });
    expect(await getSession()).toBeNull();

    // super_admin blocked on tenant host
    hoisted.cookieJar.set(
      COOKIE_NAME,
      await signTestJwt({ userId: "super-1", schoolId: null }),
    );
    hoisted.userFirstMock.mockResolvedValueOnce({
      ...ACTIVE_USER,
      id: "super-1",
      role: "super_admin",
      schoolId: null,
    });
    hoisted.resolveHostContextMock.mockResolvedValueOnce({
      kind: "tenant",
      school: { id: "school-1", slug: "green-valley" },
    });
    expect(await getSession()).toBeNull();

    // Suspended school rejected
    hoisted.cookieJar.set(COOKIE_NAME, token);
    hoisted.userFirstMock.mockResolvedValueOnce(ACTIVE_USER);
    hoisted.schoolFirstMock.mockResolvedValueOnce({
      ...ACTIVE_SCHOOL,
      provisioningStatus: "suspended",
    });
    expect(await getSession()).toBeNull();
  });

  it("getSession returns DB-authoritative session with sanitized enabledModules and clears cookie", async () => {
    hoisted.cookieJar.set(
      COOKIE_NAME,
      await signTestJwt({
        userId: "user-1",
        schoolId: "school-1",
        role: "cms_manager", // stale role in JWT; DB role wins
      }),
    );
    hoisted.userFirstMock.mockResolvedValueOnce(ACTIVE_USER);
    hoisted.schoolFirstMock.mockResolvedValueOnce(ACTIVE_SCHOOL);
    hoisted.resolveHostContextMock.mockResolvedValueOnce({
      kind: "tenant",
      school: { id: "school-1", slug: "green-valley" },
    });

    const session = await getSession();
    expect(session).not.toBeNull();
    expect(session?.role).toBe("school_admin");
    expect(session?.enabledModules?.programs).toBe(true);
    expect(session?.enabledModules?.tcVerification).toBe(false);
    expect("marquee" in (session?.enabledModules ?? {})).toBe(false);

    // super_admin on platform host
    hoisted.cookieJar.set(
      COOKIE_NAME,
      await signTestJwt({ userId: "super-1", schoolId: null }),
    );
    hoisted.userFirstMock.mockResolvedValueOnce({
      ...ACTIVE_USER,
      id: "super-1",
      schoolId: null,
      role: "super_admin",
    });
    const superSession = await getSession();
    expect(superSession?.schoolId).toBeNull();
    expect(superSession?.schoolType).toBeNull();
    expect(superSession?.enabledModules).toBeUndefined();

    await clearSession();
    expect(hoisted.cookieStore.delete).toHaveBeenCalledWith(COOKIE_NAME);
  });

  it("requireSchoolAuth enforces auth, school context, role, and module guards", async () => {
    expect((await requireSchoolAuth()).status).toBe(401);

    hoisted.cookieJar.set(
      COOKIE_NAME,
      await signTestJwt({ userId: "super-1", schoolId: null }),
    );
    hoisted.userFirstMock.mockResolvedValueOnce({
      ...ACTIVE_USER,
      id: "super-1",
      schoolId: null,
      role: "super_admin",
    });
    expect((await requireSchoolAuth()).status).toBe(403);

    const token = await signTestJwt({
      userId: "user-1",
      schoolId: "school-1",
    });
    hoisted.cookieJar.set(COOKIE_NAME, token);

    hoisted.userFirstMock.mockResolvedValueOnce({
      ...ACTIVE_USER,
      role: "crm_manager",
    });
    hoisted.schoolFirstMock.mockResolvedValueOnce(ACTIVE_SCHOOL);
    expect((await requireSchoolAuth(["school_admin"])).status).toBe(403);

    hoisted.userFirstMock.mockResolvedValueOnce(ACTIVE_USER);
    hoisted.schoolFirstMock.mockResolvedValueOnce(ACTIVE_SCHOOL);
    expect(
      (await requireSchoolAuth(["school_admin"], "tcVerification")).status,
    ).toBe(403);

    hoisted.userFirstMock.mockResolvedValueOnce(ACTIVE_USER);
    hoisted.schoolFirstMock.mockResolvedValueOnce(ACTIVE_SCHOOL);
    const ok = await requireSchoolAuth(["school_admin"], "programs");
    expect(ok.status).toBe(200);
    expect(ok.error).toBeNull();
    expect(ok.session?.schoolId).toBe("school-1");
  });
});
