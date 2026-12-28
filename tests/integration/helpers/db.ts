import crypto from "node:crypto";
import { SignJWT } from "jose";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract as TenantContract } from "@/prisma/tenant/contract.d.js";
import tenantContractJson from "@/prisma/tenant/contract.json" with { type: "json" };
import { encryptDbUrl } from "@/lib/prisma/crypto";
import { controlDb, evictTenantDb } from "@/lib/prisma/resolver";
import type { UserRole } from "@/lib/auth";

const tenantContract = contractFromJson<TenantContract>(tenantContractJson);

export const SESSION_COOKIE = "school_cms_session";

function assertSafeTestDbUrl(name: string): string {
  const url = process.env[name];
  if (!url) throw new Error(`Missing ${name} in .env.test`);

  const parsed = new URL(url);
  const isLocal =
    parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  const dbName = parsed.pathname.replace(/^\//, "");

  if (!isLocal || !dbName.endsWith("_test")) {
    throw new Error(
      `REFUSED: ${name} must point to a local *_test database (got ${parsed.hostname}/${dbName})`,
    );
  }
  return url;
}

export const TEST_TENANT_A_URL = assertSafeTestDbUrl("TEST_TENANT_A_DB_URL");
export const TEST_TENANT_B_URL = assertSafeTestDbUrl("TEST_TENANT_B_DB_URL");
assertSafeTestDbUrl("CONTROL_DATABASE_URL");

export function createDirectTenantDb(url: string) {
  return postgres({ contract: tenantContract, url });
}

export async function signSessionToken(params: {
  userId: string;
  schoolId: string | null;
  role: UserRole;
}): Promise<string> {
  const secret = process.env.JWT_SECRET!;
  return new SignJWT(params)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(secret));
}

export interface SeededTenant {
  schoolId: string;
  slug: string;
  customDomain: string;
  tenantKey: string;
  adminUserId: string;
  adminEmail: string;
  token: string;
  tenantDb: ReturnType<typeof createDirectTenantDb>;
}

/**
 * Ek isolated test school + school_admin user seed karta hai.
 * Note: apne prisma/control/contract.d.ts ke required columns (e.g. passwordHash, themeConfig) match kar lena.
 */
export async function seedActiveTenant(label: "a" | "b"): Promise<SeededTenant> {
  const suffix = `${label}-${crypto.randomUUID().slice(0, 8)}`;
  const schoolId = crypto.randomUUID();
  const adminUserId = crypto.randomUUID();
  const slug = `school-${suffix}`;
  const customDomain = `${slug}.in`;
  const tenantKey = `tenant_${suffix.replace(/-/g, "_")}`;
  const rawDbUrl = label === "a" ? TEST_TENANT_A_URL : TEST_TENANT_B_URL;
  const adminEmail = `admin-${suffix}@test.local`;

  await controlDb.orm.public.Schools.create({
    id: schoolId,
    name: `Test School ${label.toUpperCase()}`,
    slug,
    customDomain,
    tenantKey,
    dbConnectionRef: encryptDbUrl(rawDbUrl),
    provisioningStatus: "active",
    isActive: true,
    schoolType: "k12",
    enabledModules: {
      achievements: true,
      mandatoryDisclosure: true,
      tcVerification: true,
      videoGallery: false,
      admissionCrm: true,
      programs: true,
      faculty: true,
      campusLife: true,
    },
    themeConfig: {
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
    },
  });

  await controlDb.orm.public.Users.create({
    id: adminUserId,
    schoolId,
    name: `Admin ${label.toUpperCase()}`,
    email: adminEmail,
    passwordHash: "not-used-in-jwt-tests", // login route test mein real bcrypt hash dena
    role: "school_admin",
    isActive: true,
  });

  const token = await signSessionToken({
    userId: adminUserId,
    schoolId,
    role: "school_admin",
  });

  return {
    schoolId,
    slug,
    customDomain,
    tenantKey,
    adminUserId,
    adminEmail,
    token,
    tenantDb: createDirectTenantDb(rawDbUrl),
  };
}

export async function cleanupTenant(tenant: SeededTenant) {
  evictTenantDb(tenant.tenantKey);
  await tenant.tenantDb.close();
  // Control DB cleanup — apne ORM delete method ke hisaab se exact syntax match kar lena
  await controlDb.orm.public.Users.where({ id: tenant.adminUserId }).delete();
  await controlDb.orm.public.Schools.where({ id: tenant.schoolId }).delete();
}
