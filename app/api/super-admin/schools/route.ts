import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { schools, users, crmStages, type SchoolType, type TenantThemeConfig } from "@/db/schema";
import { getSession } from "@/lib/auth";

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

  try {
    const body = await req.json();
    const name = body.name?.trim();
    const slug = body.slug?.toLowerCase().trim().replace(/[^a-z0-9-]/g, "");
    const customDomain = body.customDomain?.toLowerCase().trim() || null;
    const adminName = body.adminName?.trim() || `${name} Admin`;
    const adminEmail = body.adminEmail?.toLowerCase().trim();
    const adminPassword = body.adminPassword;
    const schoolType: SchoolType =
      body.school_type === "preschool" || body.school_type === "college" || body.school_type === "k12"
        ? body.school_type
        : body.preset === "preschool"
          ? "preschool"
          : "k12";

    if (!name || !slug || !adminEmail || !adminPassword) {
      return NextResponse.json(
        { error: "School name, slug, admin email, and password are required" },
        { status: 400 }
      );
    }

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
        }))
      );

      return school;
    });

    return NextResponse.json({ school: createdSchool }, { status: 201 });
  } catch (err: unknown) {
    const pgError = err as { code?: string };
    if (pgError?.code === "23505") {
      return NextResponse.json(
        { error: "Slug, custom domain, or admin email already exists" },
        { status: 409 }
      );
    }
    console.error("Onboarding error:", err);
    return NextResponse.json({ error: "Failed to onboard school" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id, isActive } = await req.json();
  if (!id || typeof isActive !== "boolean") {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const [updated] = await db
    .update(schools)
    .set({ isActive })
    .where(eq(schools.id, id))
    .returning();

  return NextResponse.json({ school: updated });
}