import { NextResponse } from "next/server";
import { notFound } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession, type UserRole } from "@/lib/auth";
import { isModuleAllowedForType } from "@/lib/institution-capabilities";
import {
  getSchoolByDomain,
  resolvePublicTenantFromRequest,
} from "@/lib/tenant";
import type { EnabledModules, SchoolType } from "@/types/school";

export type OptionalModuleKey =
  | "tcVerification"
  | "mandatoryDisclosure"
  | "achievements";

interface AdminGuardOptions {
  roles: UserRole[];
  module?: OptionalModuleKey;
}

interface PublicGuardOptions {
  module?: OptionalModuleKey;
}

function isOptionalModuleActive(
  schoolType: SchoolType,
  enabledModules: Partial<EnabledModules> | undefined,
  module: OptionalModuleKey,
): boolean {
  // Mandatory Disclosure is locked ON for K-12 and OFF for Preschool/College
  if (module === "mandatoryDisclosure") {
    return schoolType === "k12";
  }

  return (
    isModuleAllowedForType(schoolType, module) &&
    Boolean(enabledModules?.[module])
  );
}

export async function requireAdmin({ roles, module }: AdminGuardOptions) {
  // 1. Authentication
  const session = await getSession();
  if (!session) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  // 2. Role Authorization
  if (!roles.includes(session.role)) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  // 3. Super Admin has platform-wide scope (no schoolId)
  if (session.role === "super_admin") {
    return { ok: true as const, session, school: null };
  }

  // 4. Tenant Scope & Active School Check
  if (!session.schoolId) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "School scope missing" },
        { status: 403 },
      ),
    };
  }

  // Reuse live school data from getSession() when available; fallback to DB
  let school: {
    id: string;
    isActive: boolean;
    schoolType: SchoolType;
    enabledModules: EnabledModules;
  } | null =
    session.schoolType && session.enabledModules
      ? {
          id: session.schoolId,
          isActive: true,
          schoolType: session.schoolType,
          enabledModules: session.enabledModules,
        }
      : null;

  if (!school) {
    const dbSchool = await db.orm.public.Schools.select(
      "id",
      "isActive",
      "schoolType",
      "enabledModules",
    )
      .where({ id: session.schoolId })
      .first();

    if (!dbSchool || !dbSchool.isActive) {
      return {
        ok: false as const,
        response: NextResponse.json(
          { error: "Institution inactive or not found" },
          { status: 403 },
        ),
      };
    }

    school = {
      id: dbSchool.id,
      isActive: dbSchool.isActive,
      schoolType: dbSchool.schoolType as SchoolType,
      enabledModules: (dbSchool.enabledModules ?? {}) as EnabledModules,
    };
  }

  // 5. Optional / Category-Locked Module Guard
  if (
    module &&
    !isOptionalModuleActive(school.schoolType, school.enabledModules, module)
  ) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: `Module '${module}' is disabled for this institution` },
        { status: 403 },
      ),
    };
  }

  return { ok: true as const, session, school };
}

/**
 * Public API routes guard (resolves active tenant from trusted request host).
 */
export async function requirePublicTenant(
  req: Request,
  options: PublicGuardOptions = {},
) {
  const school = await resolvePublicTenantFromRequest(req);
  if (!school) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Institution not found or inactive" },
        { status: 404 },
      ),
    };
  }

  if (
    options.module &&
    !isOptionalModuleActive(
      school.schoolType,
      school.enabledModules,
      options.module,
    )
  ) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Not found" },
        { status: 404 },
      ),
    };
  }

  return { ok: true as const, school };
}

/**
 * Public Server Component pages guard (triggers 404 when tenant or module is unavailable).
 */
export async function requirePublicPage(
  rawDomain: string,
  options: PublicGuardOptions = {},
) {
  const school = await getSchoolByDomain(rawDomain);
  if (!school) {
    notFound();
  }

  if (
    options.module &&
    !isOptionalModuleActive(
      school.schoolType,
      school.enabledModules,
      options.module,
    )
  ) {
    notFound();
  }

  return school;
}
