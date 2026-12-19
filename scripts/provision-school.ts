import "dotenv/config";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { controlDb, getTenantDb } from "@/lib/prisma/resolver";
import { encryptDbUrl } from "@/lib/prisma/crypto";

const execFileAsync = promisify(execFile);

const TENANT_PRISMA_CONFIG = "./prisma.tenant.config.ts";

const DEFAULT_CRM_STAGES = [
  { name: "New", position: 1, isFinal: false },
  { name: "Contacted", position: 2, isFinal: false },
  { name: "Follow-up", position: 3, isFinal: false },
  { name: "Campus Visit", position: 4, isFinal: false },
  { name: "Interested", position: 5, isFinal: false },
  { name: "Admitted", position: 6, isFinal: true },
  { name: "Closed / Lost", position: 7, isFinal: true },
] as const;

export interface ProvisionSchoolInput {
  name: string;
  slug: string;
  schoolType: "preschool" | "k12" | "college";
  tenantDatabaseUrl: string; // Naye Prisma Postgres DB ka URL
  customDomain?: string;
  adminUser: {
    name: string;
    email: string;
    passwordHash: string;
  };
}

async function runTenantCli(args: string[]) {
  const { stdout, stderr } = await execFileAsync("npx", ["prisma", ...args], {
    env: process.env,
  });
  if (stderr.trim()) {
    console.warn("[prisma-cli]", stderr.trim());
  }
  return stdout;
}

export async function provisionSchool(input: ProvisionSchoolInput) {
  const normalizedSlug = input.slug.toLowerCase().trim();
  const tenantKey = `school_${normalizedSlug.replace(/[^a-z0-9_]/g, "_")}`;
  const encryptedDbRef = encryptDbUrl(input.tenantDatabaseUrl);

  // Step 1: Idempotent Control Plane school record (status = "pending")
  let school = await controlDb.orm.public.Schools.where({ slug: normalizedSlug }).first();

  if (!school) {
    school = await controlDb.orm.public.Schools.create({
      name: input.name,
      slug: normalizedSlug,
      customDomain: input.customDomain?.toLowerCase() ?? null,
      tenantKey,
      dbConnectionRef: encryptedDbRef,
      provisioningStatus: "pending",
      schoolType: input.schoolType,
      themeConfig: {},
      enabledModules: { cms: true, crm: true, erp: false },
      isActive: true,
    });
  } else if (school.provisioningStatus === "active") {
    console.log(`[provision] School "${normalizedSlug}" is already active. Skipping.`);
    return school;
  }

  // Step 2: Bootstrap empty tenant DB with Prisma ORM 8 contract & verify
  console.log(`[provision] Initializing tenant DB for ${tenantKey}...`);
  await runTenantCli([
    "db",
    "init",
    "--config",
    TENANT_PRISMA_CONFIG,
    "--db",
    input.tenantDatabaseUrl,
    "--no-advance-ref",
  ]);

  await runTenantCli([
    "db",
    "verify",
    "--config",
    TENANT_PRISMA_CONFIG,
    "--db",
    input.tenantDatabaseUrl,
  ]);

  // Step 3: Seed default CRM stages inside isolated tenant DB (idempotent)
  const tenantDb = getTenantDb(tenantKey, encryptedDbRef);
  await tenantDb.orm.public.CrmStages.createAll([...DEFAULT_CRM_STAGES], {
    onConflict: "skip",
  });

  // Step 4: Create initial school_admin in Control Plane & activate school atomically
  const activatedSchool = await controlDb.transaction(async (tx) => {
    const existingAdmin = await tx.orm.public.Users.where({
      email: input.adminUser.email.toLowerCase(),
    }).first();

    if (!existingAdmin) {
      await tx.orm.public.Users.create({
        schoolId: school.id,
        name: input.adminUser.name,
        email: input.adminUser.email.toLowerCase(),
        passwordHash: input.adminUser.passwordHash,
        role: "school_admin",
        isActive: true,
      });
    }

    return tx.orm.public.Schools.where({ id: school.id }).update({
      provisioningStatus: "active",
      dbConnectionRef: encryptedDbRef,
    });
  });

  console.log(`[provision] School "${activatedSchool?.name}" (${tenantKey}) is now ACTIVE.`);
  return activatedSchool;
}