import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import { LRUCache } from "lru-cache";

import type { Contract as ControlContract } from "@/prisma/control/contract.d.js";
import controlContractJson from "@/prisma/control/contract.json" with { type: "json" };
import type { Contract as TenantContract } from "@/prisma/tenant/contract.d.js";
import tenantContractJson from "@/prisma/tenant/contract.json" with { type: "json" };
import { decryptDbUrl } from "@/lib/prisma/crypto";

const controlContract = contractFromJson<ControlContract>(controlContractJson);
const tenantContract = contractFromJson<TenantContract>(tenantContractJson);

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME,
);
const TENANT_LRU_TTL_MS = IS_SERVERLESS ? 1000 * 60 * 5 : 1000 * 60 * 15;
const CLOSE_GRACE_MS = 5_000;

interface CachedTenantEntry {
  ref: string;
  client: TenantDb;
}

const globalForPrisma = globalThis as unknown as {
  controlDb?: ReturnType<typeof createControlDb>;
  tenantCache?: LRUCache<string, CachedTenantEntry>;
};

function parsePositiveIntEnv(
  raw: string | undefined,
  fallback: number,
): number {
  if (!raw || !/^\d+$/.test(raw.trim())) return fallback;
  const parsed = Number(raw.trim());
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const TENANT_LRU_MAX = parsePositiveIntEnv(
  process.env.TENANT_LRU_MAX,
  IS_SERVERLESS ? 10 : 30,
);

function createControlDb() {
  const url = process.env["CONTROL_DATABASE_URL"];
  if (!url) throw new Error("CONTROL_DATABASE_URL is not configured.");
  return postgres({ contract: controlContract, url });
}

export const controlDb = globalForPrisma.controlDb ?? createControlDb();
globalForPrisma.controlDb = controlDb;

export type ControlDb = typeof controlDb;
export type TenantDb = ReturnType<typeof createTenantClient>;

function createTenantClient(connectionUrl: string) {
  return postgres({
    contract: tenantContract,
    url: connectionUrl,
  });
}

function schedulePoolClose(client: TenantDb, tenantKey: string) {
  const timer = setTimeout(() => {
    void client.close().catch((err) => {
      console.error(`[tenant-lru] Failed closing pool for ${tenantKey}:`, err);
    });
  }, CLOSE_GRACE_MS);

  // Do not block serverless container freeze/shutdown waiting for the grace timer
  timer.unref?.();
}

const tenantCache =
  globalForPrisma.tenantCache ??
  new LRUCache<string, CachedTenantEntry>({
    max: TENANT_LRU_MAX,
    ttl: TENANT_LRU_TTL_MS,
    updateAgeOnGet: true,
    dispose: (entry, tenantKey) => {
      schedulePoolClose(entry.client, tenantKey);
    },
  });

globalForPrisma.tenantCache = tenantCache;

export class TenantResolutionError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "TenantResolutionError";
  }
}

export function getTenantDb(
  tenantKey: string,
  encryptedDbRef: string,
): TenantDb {
  const cached = tenantCache.get(tenantKey);
  if (cached && cached.ref === encryptedDbRef) {
    return cached.client;
  }

  const connectionUrl = decryptDbUrl(encryptedDbRef);
  const client = createTenantClient(connectionUrl);
  // Overwriting an existing key triggers `dispose` on the stale entry automatically
  tenantCache.set(tenantKey, { ref: encryptedDbRef, client });
  return client;
}

export function evictTenantDb(tenantKey: string): void {
  tenantCache.delete(tenantKey);
}

export async function resolveTenantBySchoolId(schoolId: string) {
  const school = await controlDb.orm.public.Schools.where({
    id: schoolId,
  }).first();

  if (!school || !school.isActive || school.provisioningStatus !== "active") {
    if (school?.tenantKey) evictTenantDb(school.tenantKey);
    throw new TenantResolutionError(
      "School is inactive or not provisioned.",
      403,
    );
  }
  if (!school.dbConnectionRef) {
    evictTenantDb(school.tenantKey);
    throw new TenantResolutionError("Tenant database reference missing.", 500);
  }

  return {
    school,
    tenantDb: getTenantDb(school.tenantKey, school.dbConnectionRef),
  };
}
