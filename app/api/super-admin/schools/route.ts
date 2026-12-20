import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { controlDb, evictTenantDb, getTenantDb } from "@/lib/prisma/resolver";
import { encryptDbUrl } from "@/lib/prisma/crypto";
import { hasPermission } from "@/lib/permissions";
import type { SchoolType, TenantThemeConfig } from "@/lib/theme-tokens";
import {
  getDefaultEnabledModules,
  sanitizeEnabledModules,
} from "@/lib/institution-capabilities";
import { requireAdmin } from "@/lib/guards";
import {
  addDomainToVercel,
  checkDomainOnVercel,
  isVercelDomainsConfigured,
  removeDomainFromVercel,
  verifyDomainOnVercel,
  type VercelDomainStatus,
} from "@/lib/vercel-domains";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

const ROOT_HOST = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000")
  .toLowerCase()
  .trim()
  .replace(/:\d+$/, "")
  .replace(/^www\./, "");

const RESERVED_SLUGS = new Set([
  "admin",
  "super-admin",
  "api",
  "www",
  "app",
  "auth",
  "login",
  "logout",
  "static",
  "public",
  "assets",
]);

const customDomainSchema = z.preprocess(
  (val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val !== "string") return val;
    const cleaned = val
      .trim()
      .toLowerCase()
      .replace(/^www\./, "");
    return cleaned === "" ? null : cleaned;
  },
  z
    .string()
    .max(253, "Custom domain is too long")
    .regex(
      /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/,
      "Invalid custom domain format (e.g. stxaviers.in)",
    )
    .refine(
      (d) => d !== ROOT_HOST && !d.endsWith(`.${ROOT_HOST}`),
      "Cannot use platform root domain as a custom domain",
    )
    .nullable()
    .optional(),
);

const optionalPostgresUrlSchema = z.preprocess(
  (val) => {
    if (val === undefined || val === null) return undefined;
    if (typeof val !== "string") return val;
    const trimmed = val.trim();
    return trimmed === "" ? undefined : trimmed;
  },
  z
    .string()
    .refine(
      (url) => /^postgres(ql)?:\/\/.+/i.test(url),
      "Tenant database URL must start with postgres:// or postgresql://",
    )
    .optional(),
);

const createSchoolSchema = z
  .object({
    name: z.string().trim().min(2, "School name is required").max(150),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^[a-z0-9](?:[a-z0-9-]{1,48}[a-z0-9])?$/,
        "Slug must be 3–50 lowercase alphanumeric characters or hyphens",
      )
      .refine((s) => !RESERVED_SLUGS.has(s), "This subdomain slug is reserved"),
    customDomain: customDomainSchema.default(null),
    tenantDatabaseUrl: optionalPostgresUrlSchema,
    adminName: z
      .string()
      .trim()
      .min(2, "Admin name must be at least 2 characters")
      .max(120)
      .optional()
      .or(z.literal("")),
    adminEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email("Valid admin email is required")
      .max(150),
    adminPassword: z
      .string()
      .min(10, "Admin password must be at least 10 characters")
      .max(128)
      .refine((p) => p.trim().length >= 8, "Password cannot be only spaces"),
    schoolType: z.enum(["preschool", "k12", "college"]).default("k12"),
  })
  .strict();

const updateSchoolAdminSchema = z
  .object({
    id: z.string().uuid("Invalid school ID"),
    isActive: z.boolean().optional(),
    provisioningStatus: z.enum(["pending", "active", "suspended"]).optional(),
    tenantDatabaseUrl: optionalPostgresUrlSchema,
    schoolType: z.enum(["preschool", "k12", "college"]).optional(),
    customDomain: customDomainSchema,
    verifyDomain: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.isActive !== undefined ||
      data.provisioningStatus !== undefined ||
      data.tenantDatabaseUrl !== undefined ||
      data.schoolType !== undefined ||
      data.customDomain !== undefined ||
      data.verifyDomain === true,
    {
      message:
        "Provide at least isActive, provisioningStatus, tenantDatabaseUrl, schoolType, customDomain, or verifyDomain",
    },
  );

const DEFAULT_STAGES = [
  { name: "New Enquiry", position: 1, isFinal: false },
  { name: "Contacted", position: 2, isFinal: false },
  { name: "Campus Visit", position: 3, isFinal: false },
  { name: "Interaction / Test", position: 4, isFinal: false },
  { name: "Admitted", position: 5, isFinal: true },
  { name: "Lost", position: 6, isFinal: true },
] as const;

function buildInitialTheme(schoolType: SchoolType): TenantThemeConfig {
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

  if (schoolType === "college") {
    return {
      school_type: "college",
      preset_id: "campus_slate",
      tokens: {
        primary: "#0f172a",
        primary_foreground: "#FFFFFF",
        accent: "#0369a1",
        accent_foreground: "#FFFFFF",
        radius: "0.375rem",
        font_heading: "Inter",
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

export async function GET() {
  const auth = await requireAdmin({
    permission: "platform.schools.provision",
  });
  if (!auth.ok) return auth.response;

  const allSchools = await controlDb.orm.public.Schools.select(
    "id",
    "name",
    "slug",
    "tenantKey",
    "customDomain",
    "schoolType",
    "provisioningStatus",
    "isActive",
    "phone",
    "email",
    "createdAt",
  )
    .orderBy((s) => s.createdAt.desc())
    .all();

  return NextResponse.json(
    { schools: allSchools },
    { headers: NO_STORE_HEADERS },
  );
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    permission: "platform.schools.provision",
  });
  if (!auth.ok) return auth.response;

  const parsed = createSchoolSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid onboarding payload",
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const {
    name,
    slug,
    customDomain,
    tenantDatabaseUrl,
    adminEmail,
    adminPassword,
    schoolType,
  } = parsed.data;
  const adminName = parsed.data.adminName || `${name} Admin`;
  const tenantKey = `school_${slug.replace(/[^a-z0-9_]/g, "_")}`;

  try {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    const themeConfig = buildInitialTheme(schoolType);
    const encryptedDbRef = tenantDatabaseUrl
      ? encryptDbUrl(tenantDatabaseUrl)
      : null;

    // 1. Create Control Plane records atomically (status starts as "pending")
    let createdSchool = await controlDb.transaction(async (tx) => {
      const school = await tx.orm.public.Schools.create({
        name,
        slug,
        tenantKey,
        dbConnectionRef: encryptedDbRef,
        provisioningStatus: "pending",
        customDomain,
        schoolType,
        announcementText: `Admissions Open for Session 2027–28 at ${name}`,
        themeConfig,
        enabledModules: getDefaultEnabledModules(schoolType),
      });

      await tx.orm.public.Users.create({
        schoolId: school.id,
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: "school_admin",
      });

      return school;
    });

    // 2. If a pre-initialized tenant DB URL was supplied, seed CRM stages & activate
    let provisioningWarning: string | null = null;
    if (encryptedDbRef) {
      try {
        const tenantDb = getTenantDb(tenantKey, encryptedDbRef);
        await tenantDb.orm.public.CrmStages.createAll([...DEFAULT_STAGES], {
          onConflict: "skip",
        });

        const activated = await controlDb.orm.public.Schools.where({
          id: createdSchool.id,
        }).update({
          provisioningStatus: "active",
        });
        if (activated) {
          createdSchool = activated;
        }
      } catch (seedErr) {
        console.error(
          `[onboard] Tenant DB seed skipped for ${tenantKey} (likely uninitialized):`,
          seedErr,
        );
        evictTenantDb(tenantKey);
        provisioningWarning =
          "School created in pending state. Run tenant DB init/provisioning script to initialize schema and activate.";
      }
    } else {
      provisioningWarning =
        "School created in pending state without a tenant database URL. Run provisioning to activate.";
    }

    let domainSync:
      | { synced: true; status: VercelDomainStatus }
      | { synced: false; error: string }
      | null = null;

    if (customDomain) {
      if (!isVercelDomainsConfigured()) {
        domainSync = {
          synced: false,
          error:
            "Vercel Domains API env vars are not configured; add domain manually in Vercel.",
        };
      } else {
        try {
          await addDomainToVercel(customDomain);
          const status = await checkDomainOnVercel(customDomain);
          domainSync = { synced: true, status };
        } catch (vercelErr) {
          console.error("Vercel addDomain error during onboarding:", vercelErr);
          domainSync = {
            synced: false,
            error:
              vercelErr instanceof Error
                ? vercelErr.message
                : "Failed to register domain on Vercel",
          };
        }
      }
    }

    return NextResponse.json(
      {
        school: {
          id: createdSchool.id,
          name: createdSchool.name,
          slug: createdSchool.slug,
          tenantKey: createdSchool.tenantKey,
          customDomain: createdSchool.customDomain,
          schoolType: createdSchool.schoolType,
          provisioningStatus: createdSchool.provisioningStatus,
          isActive: createdSchool.isActive,
          createdAt: createdSchool.createdAt,
        },
        domainSync,
        ...(provisioningWarning ? { provisioningWarning } : {}),
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (err: unknown) {
    const pgError = err as { code?: string; cause?: { code?: string } };
    if (pgError?.code === "23505" || pgError?.cause?.code === "23505") {
      return NextResponse.json(
        { error: "Slug, custom domain, or admin email already exists" },
        { status: 409, headers: NO_STORE_HEADERS },
      );
    }
    console.error("Onboarding error:", err);
    return NextResponse.json(
      { error: "Failed to onboard school" },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    permission: "platform.schools.provision",
  });
  if (!auth.ok) return auth.response;

  const parsed = updateSchoolAdminSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const {
    id,
    isActive,
    provisioningStatus,
    tenantDatabaseUrl,
    schoolType,
    customDomain,
    verifyDomain,
  } = parsed.data;

  if (
    schoolType !== undefined &&
    !hasPermission(auth.session.role, "platform.schools.change_type")
  ) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const existing = await controlDb.orm.public.Schools.select(
    "id",
    "name",
    "slug",
    "tenantKey",
    "customDomain",
    "schoolType",
    "provisioningStatus",
    "isActive",
    "enabledModules",
    "themeConfig",
    "createdAt",
  )
    .where({ id })
    .first();

  if (!existing) {
    return NextResponse.json(
      { error: "School not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const updates: {
    isActive?: boolean;
    provisioningStatus?: "pending" | "active" | "suspended";
    dbConnectionRef?: string;
    schoolType?: SchoolType;
    customDomain?: string | null;
    enabledModules?: ReturnType<typeof sanitizeEnabledModules>;
    themeConfig?: TenantThemeConfig;
  } = {};

  if (isActive !== undefined) {
    updates.isActive = isActive;
  }

  if (provisioningStatus !== undefined) {
    updates.provisioningStatus = provisioningStatus;
  }

  if (tenantDatabaseUrl !== undefined) {
    updates.dbConnectionRef = encryptDbUrl(tenantDatabaseUrl);
  }

  if (schoolType !== undefined && schoolType !== existing.schoolType) {
    updates.schoolType = schoolType;
    updates.enabledModules = sanitizeEnabledModules(
      schoolType,
      (existing.enabledModules ?? {}) as Record<string, boolean>,
    );
    const prevTheme = existing.themeConfig as TenantThemeConfig | null;
    if (prevTheme && typeof prevTheme === "object" && prevTheme.tokens) {
      updates.themeConfig = {
        ...prevTheme,
        school_type: schoolType,
      };
    }
  }

  const domainChanged =
    customDomain !== undefined && customDomain !== existing.customDomain;
  let addedNewDomainOnVercel = false;

  if (domainChanged) {
    if (customDomain && isVercelDomainsConfigured()) {
      try {
        await addDomainToVercel(customDomain);
        addedNewDomainOnVercel = true;
      } catch (vercelErr) {
        return NextResponse.json(
          {
            error:
              vercelErr instanceof Error
                ? vercelErr.message
                : "Could not register custom domain on Vercel",
          },
          { status: 400, headers: NO_STORE_HEADERS },
        );
      }
    }
    updates.customDomain = customDomain;
  }

  let updated = existing;

  if (Object.keys(updates).length > 0) {
    try {
      // Agar naya DB URL attach ho raha hai ya pending se active kar rahe ho, toh stages seed + verify karo
      const activatingWithDb =
        updates.dbConnectionRef !== undefined ||
        (updates.provisioningStatus === "active" &&
          existing.provisioningStatus !== "active");

      if (activatingWithDb) {
        const effectiveDbRef =
          updates.dbConnectionRef ??
          (
            await controlDb.orm.public.Schools.select("dbConnectionRef")
              .where({ id })
              .first()
          )?.dbConnectionRef;

        if (!effectiveDbRef) {
          return NextResponse.json(
            {
              error:
                "Attach a tenant database URL before activating this school",
            },
            { status: 400, headers: NO_STORE_HEADERS },
          );
        }

        try {
          evictTenantDb(existing.tenantKey);
          const tenantDb = getTenantDb(existing.tenantKey, effectiveDbRef);
          await tenantDb.orm.public.CrmStages.createAll([...DEFAULT_STAGES], {
            onConflict: "skip",
          });
        } catch (err) {
          evictTenantDb(existing.tenantKey);
          console.error(
            `[patch] Tenant DB verification failed for ${existing.tenantKey}:`,
            err,
          );
          return NextResponse.json(
            {
              error:
                "Could not connect or seed tenant DB. Ensure schema is initialized via prisma db init first.",
            },
            { status: 400, headers: NO_STORE_HEADERS },
          );
        }
      }
      const dbResult = await controlDb.orm.public.Schools.where({ id }).update(
        updates,
      );
      if (dbResult) {
        updated = dbResult;
      }

      // Evict pooled tenant client on deactivation, suspension, or DB credential rotation
      if (
        updates.isActive === false ||
        updates.provisioningStatus === "suspended" ||
        updates.dbConnectionRef !== undefined
      ) {
        evictTenantDb(existing.tenantKey);
      }
    } catch (err: unknown) {
      if (addedNewDomainOnVercel && customDomain) {
        await removeDomainFromVercel(customDomain).catch(() => {});
      }
      const pgError = err as { code?: string; cause?: { code?: string } };
      if (pgError?.code === "23505" || pgError?.cause?.code === "23505") {
        return NextResponse.json(
          { error: "This custom domain is already assigned to another school" },
          { status: 409, headers: NO_STORE_HEADERS },
        );
      }
      console.error("Super-admin school PATCH error:", err);
      return NextResponse.json(
        { error: "Failed to update school" },
        { status: 500, headers: NO_STORE_HEADERS },
      );
    }
  }

  if (domainChanged && existing.customDomain && isVercelDomainsConfigured()) {
    await removeDomainFromVercel(existing.customDomain).catch((err) => {
      console.warn(
        `Failed to remove old Vercel domain (${existing.customDomain}):`,
        err,
      );
    });
  }

  const activeCustomDomain = updated.customDomain;
  let domainStatus: VercelDomainStatus | null = null;

  if (
    activeCustomDomain &&
    (domainChanged || verifyDomain) &&
    isVercelDomainsConfigured()
  ) {
    try {
      if (verifyDomain) {
        await verifyDomainOnVercel(activeCustomDomain);
      }
      domainStatus = await checkDomainOnVercel(activeCustomDomain);
    } catch (vercelErr) {
      console.error("Vercel domain status check error:", vercelErr);
    }
  } else if (verifyDomain && !activeCustomDomain) {
    return NextResponse.json(
      { error: "School has no custom domain configured to verify" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      school: {
        id: updated.id,
        name: updated.name,
        slug: updated.slug,
        tenantKey: updated.tenantKey,
        customDomain: updated.customDomain,
        schoolType: updated.schoolType,
        provisioningStatus: updated.provisioningStatus,
        isActive: updated.isActive,
        createdAt: updated.createdAt,
      },
      domainStatus,
    },
    { headers: NO_STORE_HEADERS },
  );
}
