import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const CONTROL_URL = "postgresql://control:pass@localhost:5432/control";

const hoisted = vi.hoisted(() => {
  const decryptDbUrlMock = vi.fn<(payload: string) => string>();
  const firstSchoolMock = vi.fn();
  const whereSchoolMock = vi.fn(() => ({ first: firstSchoolMock }));
  const contractFromJsonMock = vi.fn((json: unknown) => json);
  const createdTenantClients: Array<{
    url: string;
    close: ReturnType<typeof vi.fn>;
  }> = [];

  const controlClient = {
    orm: {
      public: {
        Schools: {
          where: whereSchoolMock,
        },
      },
    },
    close: vi.fn().mockResolvedValue(undefined),
  };

  const postgresMock = vi.fn((opts: { contract: unknown; url: string }) => {
    if (opts.url === "postgresql://control:pass@localhost:5432/control") {
      return controlClient;
    }
    const client = {
      url: opts.url,
      close: vi.fn().mockResolvedValue(undefined),
    };
    createdTenantClients.push(client);
    return client;
  });

  return {
    decryptDbUrlMock,
    firstSchoolMock,
    whereSchoolMock,
    contractFromJsonMock,
    createdTenantClients,
    controlClient,
    postgresMock,
  };
});

vi.mock("@prisma/orm-postgres/runtime", () => ({
  default: hoisted.postgresMock,
}));

vi.mock("@prisma/orm-postgres/static", () => ({
  contractFromJson: hoisted.contractFromJsonMock,
}));

vi.mock("@/prisma/control/contract.json", () => ({ default: {} }));
vi.mock("@/prisma/tenant/contract.json", () => ({ default: {} }));

vi.mock("@/lib/prisma/crypto", () => ({
  decryptDbUrl: hoisted.decryptDbUrlMock,
}));

const globalForPrisma = globalThis as unknown as {
  controlDb?: unknown;
  tenantCache?: unknown;
};

async function loadResolver(env?: Record<string, string | undefined>) {
  delete globalForPrisma.controlDb;
  delete globalForPrisma.tenantCache;
  vi.resetModules();

  vi.stubEnv("CONTROL_DATABASE_URL", CONTROL_URL);
  if (env) {
    for (const [key, value] of Object.entries(env)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        vi.stubEnv(key, value);
      }
    }
  }

  return import("@/lib/prisma/resolver");
}

describe("tenant-resolver", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    hoisted.decryptDbUrlMock.mockReset();
    hoisted.decryptDbUrlMock.mockImplementation((ref) => `postgresql://${ref}`);
    hoisted.firstSchoolMock.mockReset();
    hoisted.whereSchoolMock.mockClear();
    hoisted.postgresMock.mockClear();
    hoisted.createdTenantClients.length = 0;
  });

  afterEach(() => {
    delete globalForPrisma.controlDb;
    delete globalForPrisma.tenantCache;
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("throws on initialization when CONTROL_DATABASE_URL is missing", async () => {
    await expect(
      loadResolver({ CONTROL_DATABASE_URL: undefined }),
    ).rejects.toThrow("CONTROL_DATABASE_URL is not configured.");
  });

  it.each(["0", "-5", "abc", "3.5"])(
    "ignores invalid TENANT_LRU_MAX value %j without crashing",
    async (badMax) => {
      const mod = await loadResolver({ TENANT_LRU_MAX: badMax });
      expect(mod.getTenantDb("school-a", "ref-a")).toBeDefined();
    },
  );

  it("caches tenant client per tenantKey/ref and rotates + closes stale pool after grace period", async () => {
    const { getTenantDb } = await loadResolver();

    const first = getTenantDb("school-a", "ref-v1");
    const hit = getTenantDb("school-a", "ref-v1");
    expect(hit).toBe(first);
    expect(hoisted.decryptDbUrlMock).toHaveBeenCalledTimes(1);

    const rotated = getTenantDb("school-a", "ref-v2");
    expect(rotated).not.toBe(first);
    expect(hoisted.decryptDbUrlMock).toHaveBeenCalledTimes(2);

    const staleClient = hoisted.createdTenantClients[0];
    expect(staleClient.close).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(4_999);
    expect(staleClient.close).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(staleClient.close).toHaveBeenCalledTimes(1);
  });

  it("evictTenantDb deletes cached pool safely and catches close errors", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { evictTenantDb, getTenantDb } = await loadResolver();

    // Unknown eviction is a no-op
    expect(() => evictTenantDb("missing-tenant")).not.toThrow();

    const first = getTenantDb("school-a", "ref-v1");
    const firstClient = hoisted.createdTenantClients[0];
    firstClient.close.mockRejectedValueOnce(new Error("socket already closed"));

    evictTenantDb("school-a");
    await vi.advanceTimersByTimeAsync(5_000);

    expect(firstClient.close).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledTimes(1);

    const recreated = getTenantDb("school-a", "ref-v1");
    expect(recreated).not.toBe(first);
  });

  it("evicts the least-recently-used tenant when TENANT_LRU_MAX is exceeded", async () => {
    const { getTenantDb } = await loadResolver({ TENANT_LRU_MAX: "2" });

    getTenantDb("tenant-a", "ref-a");
    getTenantDb("tenant-b", "ref-b");
    // Refresh tenant-a so tenant-b becomes the least-recently-used entry
    getTenantDb("tenant-a", "ref-a");
    getTenantDb("tenant-c", "ref-c");

    const clientA = hoisted.createdTenantClients[0];
    const clientB = hoisted.createdTenantClients[1];
    const clientC = hoisted.createdTenantClients[2];

    await vi.advanceTimersByTimeAsync(5_000);
    expect(clientA.close).not.toHaveBeenCalled();
    expect(clientB.close).toHaveBeenCalledTimes(1);
    expect(clientC.close).not.toHaveBeenCalled();
  });

  it("resolveTenantBySchoolId returns school and cached tenantDb for active schools", async () => {
    const { resolveTenantBySchoolId } = await loadResolver();
    const activeSchool = {
      id: "school-1",
      tenantKey: "green-valley",
      isActive: true,
      provisioningStatus: "active",
      dbConnectionRef: "encrypted-ref",
    };
    hoisted.firstSchoolMock.mockResolvedValueOnce(activeSchool);

    const result = await resolveTenantBySchoolId("school-1");
    expect(hoisted.whereSchoolMock).toHaveBeenCalledWith({ id: "school-1" });
    expect(result.school).toEqual(activeSchool);
    expect(result.tenantDb).toBe(hoisted.createdTenantClients[0]);
  });

  it("resolveTenantBySchoolId throws 403/500 TenantResolutionError and evicts stale cached pools", async () => {
    const { TenantResolutionError, getTenantDb, resolveTenantBySchoolId } =
      await loadResolver();

    // Missing school
    hoisted.firstSchoolMock.mockResolvedValueOnce(null);
    await expect(resolveTenantBySchoolId("missing")).rejects.toMatchObject({
      name: "TenantResolutionError",
      statusCode: 403,
    });

    // Suspended school with previously cached pool
    getTenantDb("suspended-key", "old-ref");
    const suspendedClient = hoisted.createdTenantClients[0];
    hoisted.firstSchoolMock.mockResolvedValueOnce({
      id: "school-2",
      tenantKey: "suspended-key",
      isActive: true,
      provisioningStatus: "suspended",
      dbConnectionRef: "old-ref",
    });

    await expect(resolveTenantBySchoolId("school-2")).rejects.toBeInstanceOf(
      TenantResolutionError,
    );
    await vi.advanceTimersByTimeAsync(5_000);
    expect(suspendedClient.close).toHaveBeenCalledTimes(1);

    // Active school missing dbConnectionRef with previously cached pool
    getTenantDb("missing-ref-key", "old-ref-2");
    const missingRefClient = hoisted.createdTenantClients[1];
    hoisted.firstSchoolMock.mockResolvedValueOnce({
      id: "school-3",
      tenantKey: "missing-ref-key",
      isActive: true,
      provisioningStatus: "active",
      dbConnectionRef: null,
    });

    await expect(resolveTenantBySchoolId("school-3")).rejects.toMatchObject({
      name: "TenantResolutionError",
      statusCode: 500,
    });
    await vi.advanceTimersByTimeAsync(5_000);
    expect(missingRefClient.close).toHaveBeenCalledTimes(1);
  });
});