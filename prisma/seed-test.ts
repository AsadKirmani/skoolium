import bcrypt from "bcryptjs";
import { controlDb, getTenantDb } from "../lib/prisma/resolver";
import { getDefaultEnabledModules } from "../lib/institution-capabilities";
import type { SchoolType } from "../lib/theme-tokens";

const PASSWORD = process.env.QA_PASSWORD || "daabd789ff4ygye34ffd";

const SLUG_A = process.env.QA_SLUG_A || "greenvalley";
const SLUG_B = process.env.QA_SLUG_B || "littlebuds";

const ACCOUNTS = {
  aAdmin: process.env.QA_A_ADMIN || "adminA@test.local",
  aCms: process.env.QA_A_CMS || "cmsA@test.local",
  aCrm: process.env.QA_A_CRM || "crmA@test.local",
  bAdmin: process.env.QA_B_ADMIN || "adminB@test.local",
};

const DEFAULT_STAGES = [
  { name: "New Enquiry", position: 1, isFinal: false },
  { name: "Contacted", position: 2, isFinal: false },
  { name: "Campus Visit", position: 3, isFinal: false },
  { name: "Interaction / Test", position: 4, isFinal: false },
  { name: "Admitted", position: 5, isFinal: true },
  { name: "Lost", position: 6, isFinal: true },
];

async function upsertSchool(
  slug: string,
  name: string,
  schoolType: SchoolType,
) {
  const existing = await controlDb.orm.public.Schools.select(
    "id",
    "tenantKey",
    "dbConnectionRef",
    "provisioningStatus",
  )
    .where({ slug })
    .first();

  if (
    !existing ||
    existing.provisioningStatus !== "active" ||
    !existing.dbConnectionRef
  ) {
    throw new Error(
      `School "${slug}" is missing or not provisioned in controlDb. Provision it first via scripts/provision-school.ts before running seed-test.`,
    );
  }

  const enabledModules = getDefaultEnabledModules(schoolType);

  await controlDb.orm.public.Schools.where({ id: existing.id }).update({
    name,
    schoolType,
    isActive: true,
    enabledModules,
  });

  const tenantDb = getTenantDb(existing.tenantKey, existing.dbConnectionRef);
  const existingStage =
    await tenantDb.orm.public.CrmStages.select("id").first();

  if (!existingStage) {
    await tenantDb.orm.public.CrmStages.createAll(DEFAULT_STAGES);
  }

  return existing.id;
}

async function upsertUser(params: {
  schoolId: string;
  name: string;
  email: string;
  role: "school_admin" | "cms_manager" | "crm_manager";
  passwordHash: string;
}) {
  const email = params.email.toLowerCase().trim();
  const existing = await controlDb.orm.public.Users.select("id")
    .where({ email })
    .first();

  if (existing) {
    await controlDb.orm.public.Users.where({ id: existing.id }).update({
      schoolId: params.schoolId,
      name: params.name,
      role: params.role,
      passwordHash: params.passwordHash,
      isActive: true,
    });
    return;
  }

  await controlDb.orm.public.Users.create({
    schoolId: params.schoolId,
    name: params.name,
    email,
    passwordHash: params.passwordHash,
    role: params.role,
    isActive: true,
  });
}

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);

  const schoolAId = await upsertSchool(
    SLUG_A,
    "Green Valley Public School",
    "k12",
  );
  const schoolBId = await upsertSchool(
    SLUG_B,
    "Little Buds Playschool",
    "preschool",
  );

  await Promise.all([
    upsertUser({
      schoolId: schoolAId,
      name: "School A Admin",
      email: ACCOUNTS.aAdmin,
      role: "school_admin",
      passwordHash,
    }),
    upsertUser({
      schoolId: schoolAId,
      name: "School A CMS Manager",
      email: ACCOUNTS.aCms,
      role: "cms_manager",
      passwordHash,
    }),
    upsertUser({
      schoolId: schoolAId,
      name: "School A CRM Manager",
      email: ACCOUNTS.aCrm,
      role: "crm_manager",
      passwordHash,
    }),
    upsertUser({
      schoolId: schoolBId,
      name: "School B Admin",
      email: ACCOUNTS.bAdmin,
      role: "school_admin",
      passwordHash,
    }),
  ]);

  console.log("Test schools and QA users seeded successfully.");
}

main().catch((err) => {
  console.error("Test seed failed:", err);
  process.exit(1);
});
