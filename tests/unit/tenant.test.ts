import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hoisted = vi.hoisted(() => {
  const notFoundMock = vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  });
  const headersMock = vi.fn();
  const andMock = vi.fn((...conds: unknown[]) => ({ op: "and", conds }));
  const firstMock = vi.fn();
  const slugEqMock = vi.fn((val: string) => ({ field: "slug", val }));
  const domainEqMock = vi.fn((val: string) => ({ field: "customDomain", val }));
  const isActiveEqMock = vi.fn((val: boolean) => ({ field: "isActive", val }));
  const statusEqMock = vi.fn((val: string) => ({
    field: "provisioningStatus",
    val,
  }));

  const fakeCols = {
    isActive: { eq: isActiveEqMock },
    provisioningStatus: { eq: statusEqMock },
    slug: { eq: slugEqMock },
    customDomain: { eq: domainEqMock },
  };

  const whereMock = vi.fn((fn: (s: typeof fakeCols) => unknown) => {
    fn(fakeCols);
    return { first: firstMock };
  });
  const selectMock = vi.fn(() => ({ where: whereMock }));
  const getTenantDbMock = vi.fn((key: string, ref: string) => ({
    mockTenantClient: true,
    key,
    ref,
  }));

  return {
    notFoundMock,
    headersMock,
    andMock,
    firstMock,
    slugEqMock,
    domainEqMock,
    isActiveEqMock,
    statusEqMock,
    whereMock,
    selectMock,
    getTenantDbMock,
  };
});

vi.mock("react", () => ({
  cache: <T>(fn: T): T => fn,
}));

vi.mock("next/navigation", () => ({
  notFound: hoisted.notFoundMock,
}));

vi.mock("next/headers", () => ({
  headers: hoisted.headersMock,
}));

vi.mock("@prisma/orm-postgres/orm-client", () => ({
  and: hoisted.andMock,
}));

vi.mock("@/lib/prisma/resolver", () => ({
  controlDb: {
    orm: {
      public: {
        Schools: {
          select: hoisted.selectMock,
        },
      },
    },
  },
  getTenantDb: hoisted.getTenantDbMock,
}));

const BASE_SCHOOL_ROW = {
  id: "school-1",
  name: "Green Valley Preschool",
  slug: "green-valley",
  customDomain: "greenvalley.in",
  tenantKey: "tenant_green_valley",
  dbConnectionRef: "iv:tag:ciphertext",
  provisioningStatus: "active",
  logoUrl: null,
  phone: "9876543210",
  email: "info@greenvalley.in",
  whatsapp: null,
  address: "Lucknow",
  announcementText: null,
  timings: null,
  themeConfig: {
    school_type: "preschool",
    preset_id: "sunny_play",
    tokens: {
      primary: "#B45309",
      primary_foreground: "#FFFFFF",
      accent: "#0284C7",
      accent_foreground: "#FFFFFF",
      radius: "1rem",
      font_heading: "Fredoka",
    },
  },
  enabledModules: {
    programs: false,
    tcVerification: true,
    achievements: true,
    marquee: true,
  },
  isActive: true,
  disclosureInfo: null,
  schoolType: "preschool",
  institutionContent: null,
};

async function loadTenant(
  rootDomain = "skoolium.in",
  extraEnv?: Record<string, string | undefined>,
) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_ROOT_DOMAIN", rootDomain);
  delete process.env.VERCEL;
  delete process.env.TRUST_PROXY_HEADERS;

  if (extraEnv) {
    for (const [key, value] of Object.entries(extraEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        vi.stubEnv(key, value);
      }
    }
  }

  return import("@/lib/tenant");
}

describe("lib/tenant", () => {
  beforeEach(() => {
    hoisted.notFoundMock.mockClear();
    hoisted.headersMock.mockReset();
    hoisted.firstMock.mockReset();
    hoisted.slugEqMock.mockClear();
    hoisted.domainEqMock.mockClear();
    hoisted.isActiveEqMock.mockClear();
    hoisted.statusEqMock.mockClear();
    hoisted.whereMock.mockClear();
    hoisted.selectMock.mockClear();
    hoisted.getTenantDbMock.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("normalizeDomainInput resolves plain slugs, subdomains, and custom domains while rejecting reserved/spoofed inputs", async () => {
    const { normalizeDomainInput } = await loadTenant("skoolium.in");

    expect(normalizeDomainInput("green-valley")).toBe("green-valley");
    expect(normalizeDomainInput("Green-Valley")).toBe("green-valley");
    expect(normalizeDomainInput("green-valley.skoolium.in")).toBe(
      "green-valley",
    );
    expect(normalizeDomainInput("www.green-valley.skoolium.in:443")).toBe(
      "green-valley",
    );
    expect(normalizeDomainInput("www.StXaviers.IN:443")).toBe("stxaviers.in");
    expect(normalizeDomainInput("stxaviers.in")).toBe("stxaviers.in");

    for (const bad of [
      "",
      "   ",
      "%E0%A4%A",
      "skoolium.in",
      "www.skoolium.in",
      "localhost",
      "localhost:3000",
      "127.0.0.1:3000",
      "admin",
      "super-admin",
      "api",
      "login",
      "admin.skoolium.in",
      "a.b.skoolium.in",
      "https://stxaviers.in",
      "stxaviers.in/about",
      "stxaviers.in?x=1",
      "green-valley/about",
      "a".repeat(64),
      "-bad",
    ]) {
      expect(normalizeDomainInput(bad)).toBeNull();
    }

    const devTenant = await loadTenant("localhost:3000");
    expect(devTenant.normalizeDomainInput("green-valley.localhost:3000")).toBe(
      "green-valley",
    );
  });

  it("getSchoolWithTenantDb queries slug vs customDomain, strips dbConnectionRef, and sanitizes modules", async () => {
    const { getSchoolWithTenantDb, getSchoolByDomain } =
      await loadTenant("skoolium.in");

    hoisted.firstMock.mockResolvedValueOnce(BASE_SCHOOL_ROW);
    const bySlug = await getSchoolWithTenantDb("green-valley");
    expect(hoisted.isActiveEqMock).toHaveBeenCalledWith(true);
    expect(hoisted.statusEqMock).toHaveBeenCalledWith("active");
    expect(hoisted.slugEqMock).toHaveBeenCalledWith("green-valley");
    expect(hoisted.domainEqMock).not.toHaveBeenCalled();

    expect(bySlug).not.toBeNull();
    expect("dbConnectionRef" in bySlug!.school).toBe(false);
    expect(bySlug!.school.enabledModules.programs).toBe(true);
    expect(bySlug!.school.enabledModules.tcVerification).toBe(false);
    expect(bySlug!.school.enabledModules.achievements).toBe(true);
    expect("marquee" in bySlug!.school.enabledModules).toBe(false);
    expect(bySlug!.school.timings).toEqual({});
    expect(bySlug!.school.disclosureInfo).toEqual({});
    expect(bySlug!.school.institutionContent).toEqual({});
    expect(hoisted.getTenantDbMock).toHaveBeenCalledWith(
      "tenant_green_valley",
      "iv:tag:ciphertext",
    );

    hoisted.firstMock.mockResolvedValueOnce(BASE_SCHOOL_ROW);
    const byDomain = await getSchoolByDomain("greenvalley.in");
    expect(hoisted.domainEqMock).toHaveBeenCalledWith("greenvalley.in");
    expect(byDomain?.slug).toBe("green-valley");

    hoisted.firstMock.mockResolvedValueOnce({
      ...BASE_SCHOOL_ROW,
      dbConnectionRef: null,
    });
    expect(await getSchoolWithTenantDb("green-valley")).toBeNull();
  });

  it("requireTenantPage triggers notFound for missing tenant or disallowed/disabled module", async () => {
    const { requireTenantPage } = await loadTenant("skoolium.in");

    hoisted.firstMock.mockResolvedValueOnce(null);
    await expect(requireTenantPage("missing-school")).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );

    hoisted.firstMock.mockResolvedValueOnce(BASE_SCHOOL_ROW);
    await expect(
      requireTenantPage("green-valley", "tcVerification"),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    hoisted.firstMock.mockResolvedValueOnce(BASE_SCHOOL_ROW);
    const ok = await requireTenantPage("green-valley", "achievements");
    expect(ok.school.id).toBe("school-1");
  });

  it("resolvePublicTenantFromRequest trusts x-forwarded-host only behind proxy and validates Referer origin", async () => {
    // Untrusted proxy: ignores spoofed x-forwarded-host
    const direct = await loadTenant("skoolium.in");
    const spoofedReq = new Request("https://skoolium.in/api/public/notices", {
      headers: {
        host: "skoolium.in",
        "x-forwarded-host": "evil.com, greenvalley.in",
      },
    });
    expect(await direct.resolvePublicTenantFromRequest(spoofedReq)).toBeNull();

    // Cross-origin referer on root host -> null
    const crossOriginRef = new Request(
      "https://skoolium.in/api/public/notices",
      {
        headers: {
          host: "skoolium.in",
          referer: "https://evil.com/green-valley/notices",
        },
      },
    );
    expect(
      await direct.resolvePublicTenantFromRequest(crossOriginRef),
    ).toBeNull();

    // Same-origin referer on localhost dev root -> resolves slug
    const dev = await loadTenant("localhost:3000");
    hoisted.firstMock.mockResolvedValueOnce(BASE_SCHOOL_ROW);
    const devRefReq = new Request("http://localhost:3000/api/public/notices", {
      headers: {
        host: "localhost:3000",
        referer: "http://localhost:3000/green-valley/notices",
      },
    });
    const devResolved = await dev.resolvePublicTenantFromRequest(devRefReq);
    expect(devResolved?.school.slug).toBe("green-valley");

    // Trusted proxy: uses the last hop of x-forwarded-host
    const proxied = await loadTenant("skoolium.in", {
      TRUST_PROXY_HEADERS: "true",
    });
    hoisted.firstMock.mockResolvedValueOnce(BASE_SCHOOL_ROW);
    const proxiedReq = new Request("https://skoolium.in/api/public/notices", {
      headers: {
        host: "internal.local",
        "x-forwarded-host": "spoof.evil.com, greenvalley.in",
      },
    });
    const proxiedResolved =
      await proxied.resolvePublicTenantFromRequest(proxiedReq);
    expect(proxiedResolved?.school.slug).toBe("green-valley");
    expect(hoisted.domainEqMock).toHaveBeenCalledWith("greenvalley.in");
  });

  it("resolveHostContext returns platform, tenant, or unknown using Request or next/headers", async () => {
    const { resolveHostContext } = await loadTenant("skoolium.in");

    expect(
      await resolveHostContext(
        new Request("https://skoolium.in/", {
          headers: { host: "skoolium.in" },
        }),
      ),
    ).toEqual({ kind: "platform" });

    hoisted.firstMock.mockResolvedValueOnce(BASE_SCHOOL_ROW);
    expect(
      await resolveHostContext(
        new Request("https://greenvalley.in/", {
          headers: { host: "greenvalley.in" },
        }),
      ),
    ).toEqual({
      kind: "tenant",
      school: { id: "school-1", slug: "green-valley" },
    });

    hoisted.firstMock.mockResolvedValueOnce(null);
    expect(
      await resolveHostContext(
        new Request("https://unknown-school.in/", {
          headers: { host: "unknown-school.in" },
        }),
      ),
    ).toEqual({ kind: "unknown" });

    // No req passed -> uses next/headers
    hoisted.headersMock.mockResolvedValueOnce(new Headers());
    expect(await resolveHostContext()).toEqual({ kind: "unknown" });

    hoisted.headersMock.mockResolvedValueOnce(
      new Headers({ host: "skoolium.in" }),
    );
    expect(await resolveHostContext()).toEqual({ kind: "platform" });
  });
});
