import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  schools,
  users,
  crmStages,
  type SchoolType,
  type TenantThemeConfig,
} from "@/db/schema";
import { getSession } from "@/lib/auth";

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
      .max(128),
    school_type: z.enum(["preschool", "k12", "college"]).optional(),
    preset: z.string().optional(),
  })
  .strict();

const toggleSchoolStatusSchema = z
  .object({
    id: z.string().uuid("Invalid school ID"),
    isActive: z.boolean(),
  })
  .strict();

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
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const allSchools = await db
    .select()
    .from(schools)
    .orderBy(desc(schools.createdAt));

  return NextResponse.json({ schools: allSchools });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = createSchoolSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid onboarding payload" },
      { status: 400 },
    );
  }

  const {
    name,
    slug,
    customDomain,
    adminEmail,
    adminPassword,
    school_type,
    preset,
  } = parsed.data;
  const adminName = parsed.data.adminName || `${name} Admin`;
  const schoolType: SchoolType =
    school_type ?? (preset === "preschool" ? "preschool" : "k12");

  try {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    const themeConfig = buildInitialTheme(schoolType);
    const isPreschool = schoolType === "preschool";

    const createdSchool = await db.transaction(async (tx) => {
      const [school] = await tx
        .insert(schools)
        .values({
          name,
          slug,
          customDomain,
          marqueeText: `Admissions Open for Session 2026–27 at ${name}`,
          themeConfig,
          enabledModules: {
            marquee: true,
            achievements: !isPreschool,
            mandatoryDisclosure: !isPreschool,
            tcVerification: !isPreschool,
            videoGallery: !isPreschool,
            admissionCrm: true,
          },
        })
        .returning();

      await tx.insert(users).values({
        schoolId: school.id,
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: "school_admin",
      });

      await tx.insert(crmStages).values(
        DEFAULT_STAGES.map((stage) => ({
          ...stage,
          schoolId: school.id,
        })),
      );

      return school;
    });

    return NextResponse.json({ school: createdSchool }, { status: 201 });
  } catch (err: unknown) {
    const pgError = err as { code?: string };
    if (pgError?.code === "23505") {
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
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = toggleSchoolStatusSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 },
    );
  }

  const [updated] = await db
    .update(schools)
    .set({ isActive: parsed.data.isActive })
    .where(eq(schools.id, parsed.data.id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "School not found" }, { status: 404 });
  }

  return NextResponse.json({ school: updated });
}