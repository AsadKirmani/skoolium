import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/prisma/db";
import type { SchoolType, TenantThemeConfig } from "@/lib/theme-tokens";
import {
  getDefaultEnabledModules,
  sanitizeEnabledModules,
} from "@/lib/institution-capabilities";
import { requireAdmin } from "@/lib/guards";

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
    customDomain: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/,
        "Invalid custom domain format",
      )
      .refine(
        (d) => d !== ROOT_HOST && !d.endsWith(`.${ROOT_HOST}`),
        "Cannot use platform root domain as a custom domain",
      )
      .optional()
      .or(z.literal(""))
      .nullable()
      .transform((v) => (v ? v : null)),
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
    schoolType: z.enum(["preschool", "k12", "college"]).optional(),
  })
  .strict()
  .refine(
    (data) => data.isActive !== undefined || data.schoolType !== undefined,
    { message: "Provide at least isActive or schoolType to update" },
  );

const DEFAULT_STAGES = [
  { name: "New Enquiry", position: 1, isFinal: false },
  { name: "Contacted", position: 2, isFinal: false },
  { name: "Campus Visit", position: 3, isFinal: false },
  { name: "Interaction / Test", position: 4, isFinal: false },
  { name: "Admitted", position: 5, isFinal: true },
  { name: "Lost", position: 6, isFinal: true },
];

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
    roles: ["super_admin"],
  });
  if (!auth.ok) return auth.response;

  const allSchools = await db.orm.public.Schools.select(
    "id",
    "name",
    "slug",
    "customDomain",
    "schoolType",
    "isActive",
    "phone",
    "email",
    "createdAt",
  )
    .orderBy((s) => s.createdAt.desc())
    .all();

  return NextResponse.json({ schools: allSchools });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["super_admin"],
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
      { status: 400 },
    );
  }

  const { name, slug, customDomain, adminEmail, adminPassword, schoolType } =
    parsed.data;
  const adminName = parsed.data.adminName || `${name} Admin`;

  try {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    const themeConfig = buildInitialTheme(schoolType);

    const createdSchool = await db.transaction(async (tx) => {
      const school = await tx.orm.public.Schools.create({
        name,
        slug,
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

      await tx.orm.public.CrmStages.createAll(
        DEFAULT_STAGES.map((stage) => ({
          ...stage,
          schoolId: school.id,
        })),
      );

      return school;
    });

    return NextResponse.json(
      {
        school: {
          id: createdSchool.id,
          name: createdSchool.name,
          slug: createdSchool.slug,
          customDomain: createdSchool.customDomain,
          schoolType: createdSchool.schoolType,
          isActive: createdSchool.isActive,
          createdAt: createdSchool.createdAt,
        },
      },
      { status: 201 },
    );
  } catch (err: unknown) {
    const pgError = err as { code?: string; cause?: { code?: string } };
    if (pgError?.code === "23505" || pgError?.cause?.code === "23505") {
      return NextResponse.json(
        { error: "Slug, custom domain, or admin email already exists" },
        { status: 409 },
      );
    }
    console.error("Onboarding error:", err);
    return NextResponse.json(
      { error: "Failed to onboard school" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["super_admin"],
  });
  if (!auth.ok) return auth.response;

  const parsed = updateSchoolAdminSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 },
    );
  }

  const { id, isActive, schoolType } = parsed.data;

  const existing = await db.orm.public.Schools.select(
    "id",
    "schoolType",
    "enabledModules",
    "themeConfig",
  )
    .where({ id })
    .first();

  if (!existing) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  const updates: {
    isActive?: boolean;
    schoolType?: SchoolType;
    enabledModules?: ReturnType<typeof sanitizeEnabledModules>;
    themeConfig?: TenantThemeConfig;
  } = {};

  if (isActive !== undefined) {
    updates.isActive = isActive;
  }

  if (schoolType !== undefined && schoolType !== existing.schoolType) {
    updates.schoolType = schoolType;
    // Preserve existing institutionContent; sanitize module flags and sync themeConfig.school_type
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

  const updated = await db.orm.public.Schools.where({ id }).update(updates);

  return NextResponse.json({
    school: updated
      ? {
          id: updated.id,
          name: updated.name,
          slug: updated.slug,
          customDomain: updated.customDomain,
          schoolType: updated.schoolType,
          isActive: updated.isActive,
          createdAt: updated.createdAt,
        }
      : null,
  });
}
