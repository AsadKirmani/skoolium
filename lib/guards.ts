import { notFound, redirect } from "next/navigation";
import { jsonError } from "@/lib/api-helpers";
import { getSession, type UserRole } from "@/lib/auth";
import { hasPermission, type Permission } from "@/lib/permissions";
import {
  resolveTenantBySchoolId,
  TenantResolutionError,
} from "@/lib/prisma/resolver";
import {
  isSchoolModuleActive,
  sanitizeEnabledModules,
  type SchoolModuleKey,
} from "@/lib/institution-capabilities";
import {
  getSchoolWithTenantDb,
  resolvePublicTenantFromRequest,
} from "@/lib/tenant";
import type { EnabledModules, SchoolType } from "@/types/school";

export type OptionalModuleKey =
  "tcVerification" | "mandatoryDisclosure" | "achievements";

export type GuardModuleKey = SchoolModuleKey;

interface AdminGuardOptions {
  /** Preferred (PRD v1.2): action-level permission check */
  permission?: Permission;
  /** Legacy fallback during migration */
  roles?: UserRole[];
  module?: GuardModuleKey;
}

interface PublicGuardOptions {
  module?: GuardModuleKey;
}

export async function requireAdmin({
  permission,
  roles,
  module,
}: AdminGuardOptions) {
  // 1. Authentication
  const session = await getSession();
  if (!session) {
    return {
      ok: false as const,
      response: jsonError("Unauthorized", 401),
    };
  }

  // 2. Authorization (Permission-first, legacy roles fallback)
  if (permission && !hasPermission(session.role, permission)) {
    return {
      ok: false as const,
      response: jsonError("Forbidden", 403),
    };
  }
  if (roles && !roles.includes(session.role)) {
    return {
      ok: false as const,
      response: jsonError("Forbidden", 403),
    };
  }

  // 3. Super Admin has platform-wide scope (Control Plane only)
  if (session.role === "super_admin") {
    return { ok: true as const, session, school: null, tenantDb: null };
  }

  // 4. Tenant Scope & Isolated Tenant DB Resolution
  if (!session.schoolId) {
    return {
      ok: false as const,
      response: jsonError("School scope missing", 403),
    };
  }

  let resolved;
  try {
    resolved = await resolveTenantBySchoolId(session.schoolId);
  } catch (err) {
    if (err instanceof TenantResolutionError) {
      return {
        ok: false as const,
        response: jsonError(err.message, err.statusCode),
      };
    }
    throw err;
  }

  const schoolType = resolved.school.schoolType as SchoolType;
  const enabledModules = sanitizeEnabledModules(
    schoolType,
    (resolved.school.enabledModules ?? {}) as Partial<EnabledModules>,
  );

  const school = {
    id: resolved.school.id,
    isActive: resolved.school.isActive,
    schoolType,
    enabledModules,
  };

  // 5. Optional Module Guard
  if (module && !isSchoolModuleActive(schoolType, enabledModules, module)) {
    return {
      ok: false as const,
      response: jsonError(
        `Module '${module}' is disabled for this institution`,
        403,
      ),
    };
  }

  return { ok: true as const, session, school, tenantDb: resolved.tenantDb };
}

export async function requirePublicTenant(
  req: Request,
  options: PublicGuardOptions = {},
) {
  const resolved = await resolvePublicTenantFromRequest(req);
  if (!resolved) {
    return {
      ok: false as const,
      response: jsonError("Institution not found or inactive", 404),
    };
  }

  if (
    options.module &&
    !isSchoolModuleActive(
      resolved.school.schoolType,
      resolved.school.enabledModules,
      options.module,
    )
  ) {
    return {
      ok: false as const,
      response: jsonError("Not found", 404),
    };
  }

  return {
    ok: true as const,
    school: resolved.school,
    tenantDb: resolved.tenantDb,
  };
}

export async function requirePublicPage(
  rawDomain: string,
  options: PublicGuardOptions = {},
) {
  const resolved = await getSchoolWithTenantDb(rawDomain);
  if (!resolved) {
    notFound();
  }

  if (
    options.module &&
    !isSchoolModuleActive(
      resolved.school.schoolType,
      resolved.school.enabledModules,
      options.module,
    )
  ) {
    notFound();
  }

  return resolved;
}

interface AdminPageGuardOptions {
  permission: Permission;
  module?: GuardModuleKey;
  /** Redirect target when forbidden or module disabled (default: "/admin") */
  redirectTo?: string;
}

export async function requireAdminPage({
  permission,
  module,
  redirectTo = "/admin",
}: AdminPageGuardOptions) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  // Super Admin works in /super-admin (no tenant schoolId)
  if (session.role === "super_admin") {
    redirect("/super-admin");
  }

  if (!session.schoolId) {
    redirect("/login");
  }

  if (!hasPermission(session.role, permission)) {
    redirect(redirectTo);
  }

  let resolved;
  try {
    resolved = await resolveTenantBySchoolId(session.schoolId);
  } catch (err) {
    if (err instanceof TenantResolutionError) {
      redirect("/login");
    }
    throw err;
  }

  const schoolType = resolved.school.schoolType as SchoolType;
  const enabledModules = sanitizeEnabledModules(
    schoolType,
    (resolved.school.enabledModules ?? {}) as Partial<EnabledModules>,
  );

  if (module && !isSchoolModuleActive(schoolType, enabledModules, module)) {
    redirect(redirectTo);
  }

  return {
    session: { ...session, schoolId: session.schoolId },
    school: resolved.school,
    schoolType,
    enabledModules,
    tenantDb: resolved.tenantDb,
  };
}

export async function requireSuperAdminPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "super_admin") {
    redirect("/admin");
  }
  return session;
}
