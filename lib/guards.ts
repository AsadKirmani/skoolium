import { notFound } from "next/navigation";
import { db } from "@/prisma/db";
import { jsonError } from "@/lib/api-helpers";
import { getSession, type UserRole } from "@/lib/auth";
import {
  isModuleAllowedForType,
  type SchoolModuleKey,
} from "@/lib/institution-capabilities";
import {
  getSchoolByDomain,
  resolvePublicTenantFromRequest,
} from "@/lib/tenant";
import type { EnabledModules, SchoolType } from "@/types/school";

export type OptionalModuleKey =
  "tcVerification" | "mandatoryDisclosure" | "achievements";

export type GuardModuleKey = SchoolModuleKey;

interface AdminGuardOptions {
  roles: UserRole[];
  module?: GuardModuleKey;
}

interface PublicGuardOptions {
  module?: GuardModuleKey;
}

function isModuleActiveForSchool(
  schoolType: SchoolType,
  enabledModules: Partial<EnabledModules> | undefined,
  module: GuardModuleKey,
): boolean {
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
      response: jsonError("Unauthorized", 401),
    };
  }

  // 2. Role Authorization
  if (!roles.includes(session.role)) {
    return {
      ok: false as const,
      response: jsonError("Forbidden", 403),
    };
  }

  // 3. Super Admin has platform-wide scope (no schoolId)
  if (session.role === "super_admin") {
    return { ok: true as const, session, school: null };
  }

  // 4. Tenant Scope & Live School Status Check
  if (!session.schoolId) {
    return {
      ok: false as const,
      response: jsonError("School scope missing", 403),
    };
  }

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
      response: jsonError("Institution inactive or not found", 403),
    };
  }

  const school = {
    id: dbSchool.id,
    isActive: dbSchool.isActive,
    schoolType: dbSchool.schoolType as SchoolType,
    enabledModules: (dbSchool.enabledModules ?? {}) as EnabledModules,
  };

  // 5. Optional / Category-Locked Module Guard
  if (
    module &&
    !isModuleActiveForSchool(school.schoolType, school.enabledModules, module)
  ) {
    return {
      ok: false as const,
      response: jsonError(
        `Module '${module}' is disabled for this institution`,
        403,
      ),
    };
  }

  return { ok: true as const, session, school };
}

/**
 * Public API routes guard (resolves active tenant from trusted request host / referer path).
 */
export async function requirePublicTenant(
  req: Request,
  options: PublicGuardOptions = {},
) {
  const school = await resolvePublicTenantFromRequest(req);
  if (!school) {
    return {
      ok: false as const,
      response: jsonError("Institution not found or inactive", 404),
    };
  }

  if (
    options.module &&
    !isModuleActiveForSchool(
      school.schoolType,
      school.enabledModules,
      options.module,
    )
  ) {
    return {
      ok: false as const,
      response: jsonError("Not found", 404),
    };
  }

  return { ok: true as const, school };
}

/**
 * Public Server Component pages guard (triggers HTTP 404 when called outside <Suspense>).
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
    !isModuleActiveForSchool(
      school.schoolType,
      school.enabledModules,
      options.module,
    )
  ) {
    notFound();
  }

  return school;
}
