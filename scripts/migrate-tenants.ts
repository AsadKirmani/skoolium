
import "dotenv/config";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { controlDb } from "@/lib/prisma/resolver";
import { decryptDbUrl } from "@/lib/prisma/crypto";

const execFileAsync = promisify(execFile);
const TENANT_PRISMA_CONFIG = "./prisma.tenant.config.ts";
const SANDBOX_SLUG = process.env["SANDBOX_SCHOOL_SLUG"] ?? "sandbox";

async function migrateSingleDb(label: string, dbUrl: string) {
  console.log(`[migrate] Applying migrations to ${label}...`);
  await execFileAsync("npx", [
    "prisma",
    "db",
    "migrate",
    "--config",
    TENANT_PRISMA_CONFIG,
    "--db",
    dbUrl,
    "--no-advance-ref",
    "--yes",
  ]);
  await execFileAsync("npx", [
    "prisma",
    "db",
    "verify",
    "--config",
    TENANT_PRISMA_CONFIG,
    "--db",
    dbUrl,
  ]);
  console.log(`[migrate] Verified ${label}`);
}

async function runFleetMigration() {
  const activeSchools = await controlDb.orm.public.Schools.where({
    provisioningStatus: "active",
    isActive: true,
  }).all();

  const sandbox = activeSchools.find((s) => s.slug === SANDBOX_SLUG);
  const productionTenants = activeSchools.filter((s) => s.slug !== SANDBOX_SLUG);

  // 1. Always migrate sandbox tenant first — abort entire fleet if sandbox fails
  if (sandbox?.dbConnectionRef) {
    await migrateSingleDb(`SANDBOX:${sandbox.slug}`, decryptDbUrl(sandbox.dbConnectionRef));
  } else {
    throw new Error(`Sandbox school "${SANDBOX_SLUG}" not found. Aborting fleet migration.`);
  }

  // 2. Roll out sequentially to production schools and record per-school status
  const failures: Array<{ slug: string; error: string }> = [];

  for (const school of productionTenants) {
    if (!school.dbConnectionRef) continue;
    try {
      await migrateSingleDb(school.slug, decryptDbUrl(school.dbConnectionRef));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[migrate] FAILED for ${school.slug}:`, message);
      failures.push({ slug: school.slug, error: message });
    }
  }

  await controlDb.close();

  if (failures.length > 0) {
    console.error("[migrate] Fleet completed with failures:", failures);
    process.exit(1);
  }
  console.log(`[migrate] All ${productionTenants.length} active schools migrated and verified.`);
}

runFleetMigration().catch(async (err) => {
  console.error(err);
  await controlDb.close();
  process.exit(1);
});