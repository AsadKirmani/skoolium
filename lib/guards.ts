import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession, type UserRole } from "@/lib/auth";
import { isModuleAllowedForType } from "@/lib/institution-capabilities";
import type { EnabledModules, SchoolType } from "@/types/school";
import { notFound } from "next/navigation";
import {
  getSchoolByDomain,
  resolvePublicTenantFromRequest,
} from "@/lib/tenant";


export type OptionalModuleKey =
| "tcVerification"
| "mandatoryDisclosure"
| "achievements";

interface AdminGuardOptions {
    roles: UserRole[];
    module?: OptionalModuleKey; // sirf optional modules ke liye pass karo
}

interface PublicGuardOptions {
  module?: OptionalModuleKey;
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

  // Super Admin ko schoolId nahi chahiye
  if (session.role === "super_admin") {
    return { ok: true as const, session, school: null };
  }

  // 3. Tenant Scope & Active School Check
  if (!session.schoolId) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "School scope missing" }, { status: 403 }),
    };
  }

  const school = await db.orm.public.Schools.select(
    "id",
    "isActive",
    "schoolType",
    "enabledModules",
  )
    .where({ id: session.schoolId })
    .first();

  if (!school || !school.isActive) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Institution inactive or not found" }, { status: 403 }),
    };
  }

  // 4. Optional Module Guard (agar pass kiya gaya ho)
  if (module) {
    const schoolType = school.schoolType as SchoolType;
    const enabled = (school.enabledModules ?? {}) as Partial<EnabledModules>;

    if (!isModuleAllowedForType(schoolType, module) || !enabled[module]) {
      return {
        ok: false as const,
        response: NextResponse.json(
          { error: `Module '${module}' is disabled for this institution` },
          { status: 403 },
        ),
      };
    }
  }

  return { ok: true as const, session, school };
}


/**
 * Public API routes ke liye (e.g. /api/public/enquiries, /api/public/tc-verify)
 * Trusted host/domain se active school + optional module verify karta hai.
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

  if (options.module) {
    const allowed =
      isModuleAllowedForType(school.schoolType, options.module) &&
      Boolean(school.enabledModules?.[options.module]);

    if (!allowed) {
      return {
        ok: false as const,
        response: NextResponse.json(
          { error: `Module '${options.module}' is currently unavailable` },
          { status: 403 },
        ),
      };
    }
  }

  return { ok: true as const, school };
}

/**
 * Public Server Component pages ke liye (app/[domain]/**)
 * Fail hone par seedha Next.js 404 trigger karta hai.
 */
export async function requirePublicPage(
  rawDomain: string,
  options: PublicGuardOptions = {},
) {
  const school = await getSchoolByDomain(rawDomain);
  if (!school) {
    notFound();
  }

  if (options.module) {
    const allowed =
      isModuleAllowedForType(school.schoolType, options.module) &&
      Boolean(school.enabledModules?.[options.module]);

    if (!allowed) {
      notFound();
    }
  }

  return school;
}