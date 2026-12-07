import { db } from "@/prisma/db";
import { requireSchoolAuth, type UserRole } from "@/lib/auth";
import { isModuleAllowedForType } from "@/lib/institution-capabilities";
import type { EnabledModules, SchoolType } from "@/types/school";

export type OptionalModuleKey =
  | "tcVerification"
  | "mandatoryDisclosure"
  | "achievements";

const MODULE_LABELS: Record<OptionalModuleKey, string> = {
  tcVerification: "TC Verification",
  mandatoryDisclosure: "Mandatory Disclosure",
  achievements: "Achievements",
};

export async function requireSchoolModuleAuth(
  allowedRoles: UserRole[],
  moduleKey: OptionalModuleKey,
) {
  const auth = await requireSchoolAuth(allowedRoles);
  if (!auth.session) {
    return auth;
  }

  const school = await db.orm.public.Schools.select(
    "id",
    "isActive",
    "schoolType",
    "enabledModules",
  )
    .where({ id: auth.session.schoolId! })
    .first();

  if (!school || !school.isActive) {
    return {
      session: null,
      error: "Institution not found or inactive",
      status: 403 as const,
    };
  }

  const schoolType = school.schoolType as SchoolType;
  const enabledModules = (school.enabledModules ?? {}) as Partial<EnabledModules>;

  // 1. Category eligibility check
  if (!isModuleAllowedForType(schoolType, moduleKey)) {
    return {
      session: null,
      error: `${MODULE_LABELS[moduleKey]} is not available for this institution type`,
      status: 403 as const,
    };
  }

  // 2. Institution enabled-state check
  if (!enabledModules[moduleKey]) {
    return {
      session: null,
      error: `${MODULE_LABELS[moduleKey]} module is disabled in school settings`,
      status: 403 as const,
    };
  }

  return auth;
}