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

const globalForPrisma = globalThis as unknown as {
  controlDb?: ReturnType<typeof createControlDb>;
  tenantCache?: LRUCache<string, TenantDb>;
};

function createControlDb() {
  const url = process.env["CONTROL_DATABASE_URL"];
  if (!url) throw new Error("CONTROL_DATABASE_URL is not configured.");
  return postgres({ contract: controlContract, url });
}

export const controlDb = globalForPrisma.controlDb ?? createControlDb();
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.controlDb = controlDb;
}

export type ControlDb = typeof controlDb;
export type TenantDb = ReturnType<typeof createTenantClient>;

function createTenantClient(connectionUrl: string) {
  return postgres({
    contract: tenantContract,
    url: connectionUrl,
  });
}

const tenantCache =
  globalForPrisma.tenantCache ??
  new LRUCache<string, TenantDb>({
    max: 30,
    ttl: 1000 * 60 * 15,
    dispose: (client, tenantKey) => {
      void client.close().catch((err) => {
        console.error(`[tenant-lru] Failed closing pool for ${tenantKey}:`, err);
      });
    },
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.tenantCache = tenantCache;
}

export class TenantResolutionError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "TenantResolutionError";
  }
}

export function getTenantDb(tenantKey: string, encryptedDbRef: string): TenantDb {
  const cached = tenantCache.get(tenantKey);
  if (cached) return cached;

  const connectionUrl = decryptDbUrl(encryptedDbRef);
  const client = createTenantClient(connectionUrl);
  tenantCache.set(tenantKey, client);
  return client;
}

export function evictTenantDb(tenantKey: string): void {
  tenantCache.delete(tenantKey);
}

export async function resolveTenantBySchoolId(schoolId: string) {
  const school = await controlDb.orm.public.Schools.where({ id: schoolId }).first();

  if (!school || !school.isActive || school.provisioningStatus !== "active") {
    throw new TenantResolutionError("School is inactive or not provisioned.", 403);
  }
  if (!school.dbConnectionRef) {
    throw new TenantResolutionError("Tenant database reference missing.", 500);
  }

  return {
    school,
    tenantDb: getTenantDb(school.tenantKey, school.dbConnectionRef),
  };
}