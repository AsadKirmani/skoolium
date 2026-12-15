import bcrypt from "bcryptjs";
import { db } from "./db";
import { getDefaultEnabledModules } from "../lib/institution-capabilities";
import type { SchoolType, TenantThemeConfig } from "../lib/theme-tokens";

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

function buildTheme(schoolType: SchoolType): TenantThemeConfig {
  if (schoolType === "preschool") {
    return {
      school_type: "preschool",
      preset_id: "sunny_play",
      tokens: {
        primary: "#b45309",
        primary_foreground: "#FFFFFF",
        accent: "#0284c7",
        accent_foreground: "#FFFFFF",
        radius: "1rem",
        font_heading: "Fredoka",
      },
    };
  }

  return {
    school_type: "k12",
    preset_id: "classic_crest",
    tokens: {
      primary: "#112b4f",
      primary_foreground: "#FFFFFF",
      accent: "#8a5300",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Merriweather",
    },
  };
}

async function upsertSchool(slug: string, name: string, schoolType: SchoolType) {
  const existing = await db.orm.public.Schools.select("id")
    .where({ slug })
    .first();

  const enabledModules = getDefaultEnabledModules(schoolType);

  if (existing) {
    await db.orm.public.Schools.where({ id: existing.id }).update({
      name,
      schoolType,
      isActive: true,
      enabledModules,
    });

    const existingStage = await db.orm.public.CrmStages.select("id")
      .where({ schoolId: existing.id })
      .first();

    if (!existingStage) {
      await db.orm.public.CrmStages.createAll(
        DEFAULT_STAGES.map((s) => ({ ...s, schoolId: existing.id })),
      );
    }

    return existing.id;
  }

  const created = await db.orm.public.Schools.create({
    name,
    slug,
    customDomain: null,
    schoolType,
    isActive: true,
    announcementText: `Admissions Open at ${name}`,
    themeConfig: buildTheme(schoolType),
    enabledModules,
  });

  await db.orm.public.CrmStages.createAll(
    DEFAULT_STAGES.map((s) => ({ ...s, schoolId: created.id })),
  );

  return created.id;
}

async function upsertUser(params: {
  schoolId: string;
  name: string;
  email: string;
  role: "school_admin" | "cms_manager" | "crm_manager";
  passwordHash: string;
}) {
  const email = params.email.toLowerCase().trim();
  const existing = await db.orm.public.Users.select("id")
    .where({ email })
    .first();

  if (existing) {
    await db.orm.public.Users.where({ id: existing.id }).update({
      schoolId: params.schoolId,
      name: params.name,
      role: params.role,
      passwordHash: params.passwordHash,
      isActive: true,
    });
    return;
  }

  await db.orm.public.Users.create({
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