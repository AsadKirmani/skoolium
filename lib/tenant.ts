import { cache } from "react";
import { notFound } from "next/navigation";
import { db } from "@/prisma/db";
import { and, or } from "@prisma/orm-postgres/orm-client";
import type {
  EnabledModules,
  TenantThemeConfig,
  SchoolTimings,
  MandatoryDisclosureInfo,
  InstitutionContent,
} from "@/types/school";
import type { SchoolType } from "@/lib/theme-tokens";
import {
  isModuleAllowedForType,
  sanitizeEnabledModules,
} from "@/lib/institution-capabilities";

const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000")
  .toLowerCase()
  .trim();

const RESERVED_SLUGS = new Set([
  "admin",
  "super-admin",
  "api",
  "login",
  "logout",
  "auth",
  "static",
  "public",
  "assets",
  "www",
]);

export type SchoolModuleKey = keyof EnabledModules;

export function normalizeDomainInput(rawDomain: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawDomain || "");
  } catch {
    return null;
  }

  const cleaned = decoded
    .toLowerCase()
    .trim()
    .replace(/:\d+$/, "")
    .replace(/^www\./, "");

  if (!cleaned || cleaned.length > 253) return null;
  if (!/^[a-z0-9.-]+$/.test(cleaned)) return null;

  const rootHost = ROOT_DOMAIN.replace(/:\d+$/, "").replace(/^www\./, "");

  if (cleaned === rootHost) {
    return null;
  }

  if (cleaned.endsWith(`.${rootHost}`)) {
    const slugPart = cleaned.slice(0, -(rootHost.length + 1));
    // Reject nested or reserved platform hosts
    if (!slugPart || slugPart.includes(".") || RESERVED_SLUGS.has(slugPart)) {
      return null;
    }
    return slugPart;
  }

  // Reject bare reserved platform words (e.g. from root-domain path fallback)
  if (!cleaned.includes(".") && RESERVED_SLUGS.has(cleaned)) {
    return null;
  }

  return cleaned;
}

/**
 * Resolves an active school tenant by slug or customDomain.
 * Wrapped in `cache()` so layout, `generateMetadata`, and page share one DB lookup per request.
 */
export const getSchoolByDomain = cache(async (rawDomain: string) => {
  const normalized = normalizeDomainInput(rawDomain);
  if (!normalized) return null;

  const school = await db.orm.public.Schools.select(
    "id",
    "name",
    "slug",
    "customDomain",
    "logoUrl",
    "phone",
    "email",
    "whatsapp",
    "address",
    "announcementText",
    "timings",
    "themeConfig",
    "enabledModules",
    "isActive",
    "disclosureInfo",
    "schoolType",
    "institutionContent",
  )
    .where((s) =>
      and(
        s.isActive.eq(true),
        or(s.slug.eq(normalized), s.customDomain.eq(normalized)),
      ),
    )
    .first();

  if (!school) return null;

  const schoolType = school.schoolType as SchoolType;

  return {
    ...school,
    schoolType,
    enabledModules: sanitizeEnabledModules(
      schoolType,
      (school.enabledModules ?? {}) as Partial<EnabledModules>,
    ),
    themeConfig: school.themeConfig as TenantThemeConfig,
    timings: (school.timings ?? {}) as SchoolTimings,
    disclosureInfo: (school.disclosureInfo ?? {}) as MandatoryDisclosureInfo,
    institutionContent: (school.institutionContent ?? {}) as InstitutionContent,
  };
});

export async function requireTenantPage(
  rawDomain: string,
  requiredModule?: SchoolModuleKey,
) {
  const school = await getSchoolByDomain(rawDomain);
  if (!school) {
    notFound();
  }

  if (
    requiredModule &&
    (!isModuleAllowedForType(school.schoolType, requiredModule) ||
      !school.enabledModules[requiredModule])
  ) {
    notFound();
  }

  return school;
}

function getTrustedHost(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-host");
  const raw = (forwarded?.split(",")[0] || req.headers.get("host") || "")
    .toLowerCase()
    .trim();
  return raw;
}

/**
 * Resolves active school tenant for public API routes from trusted request host.
 * Never trusts client-supplied `schoolId` in request body/query.
 */
export async function resolvePublicTenantFromRequest(req: Request) {
  const rawHost = getTrustedHost(req);
  if (!rawHost) return null;

  const hostWithoutPort = rawHost.replace(/:\d+$/, "").replace(/^www\./, "");
  const rootWithoutPort = ROOT_DOMAIN.replace(/:\d+$/, "").replace(/^www\./, "");

  // 1. Subdomain or Custom Domain -> resolve directly from host
  if (hostWithoutPort !== rootWithoutPort) {
    return getSchoolByDomain(rawHost);
  }

  // 2. Root domain path-based fallback (e.g. localhost:3000/greenvalley/admission)
  // Only trust same-origin Referer path segment, never body.schoolId
  const referer = req.headers.get("referer");
  if (!referer) return null;

  try {
    const refUrl = new URL(referer);
    const refHost = refUrl.host
      .toLowerCase()
      .replace(/:\d+$/, "")
      .replace(/^www\./, "");
    if (refHost !== rootWithoutPort) return null;

    const firstSegment = refUrl.pathname.split("/").filter(Boolean)[0];
    if (!firstSegment) return null;

    return getSchoolByDomain(firstSegment);
  } catch {
    return null;
  }
}
