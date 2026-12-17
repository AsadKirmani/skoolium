import { cache } from "react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { db } from "@/prisma/db";
import {
  isModuleAllowedForType,
  sanitizeEnabledModules,
} from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import { normalizeDomainHost, ROOT_DOMAIN } from "@/lib/url-helpers";
import type {
  EnabledModules,
  InstitutionContent,
  MandatoryDisclosureInfo,
  SchoolTimings,
  TenantThemeConfig,
} from "@/types/school";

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

function stripHostPortAndWww(hostOrSlug: string): string {
  return normalizeDomainHost(hostOrSlug)
    .replace(/:\d+$/, "")
    .replace(/^www\./, "");
}

function isLocalHost(hostWithoutPort: string): boolean {
  return hostWithoutPort === "localhost" || hostWithoutPort === "127.0.0.1";
}

function isRootHost(hostWithoutPort: string): boolean {
  const rootWithoutPort = stripHostPortAndWww(ROOT_DOMAIN);
  return hostWithoutPort === rootWithoutPort || isLocalHost(hostWithoutPort);
}

export function normalizeDomainInput(rawDomain: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawDomain || "");
  } catch {
    return null;
  }

  const cleaned = stripHostPortAndWww(decoded);
  if (!cleaned || cleaned.length > 253) return null;
  if (!/^[a-z0-9.-]+$/.test(cleaned)) return null;

  const rootHost = stripHostPortAndWww(ROOT_DOMAIN);

  if (cleaned === rootHost || isLocalHost(cleaned)) {
    return null;
  }

  if (cleaned.endsWith(`.${rootHost}`)) {
    const slugPart = cleaned.slice(0, -(rootHost.length + 1));
    if (!slugPart || slugPart.includes(".") || RESERVED_SLUGS.has(slugPart)) {
      return null;
    }
    return slugPart;
  }

  if (!cleaned.includes(".") && RESERVED_SLUGS.has(cleaned)) {
    return null;
  }

  return cleaned;
}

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
  return (forwarded?.split(",")[0] || req.headers.get("host") || "").trim();
}

export async function resolvePublicTenantFromRequest(req: Request) {
  const rawHost = getTrustedHost(req);
  if (!rawHost) return null;

  const hostWithoutPort = stripHostPortAndWww(rawHost);

  if (!isRootHost(hostWithoutPort)) {
    return getSchoolByDomain(rawHost);
  }

  const referer = req.headers.get("referer");
  if (!referer) return null;

  try {
    const refUrl = new URL(referer);
    const refHost = stripHostPortAndWww(refUrl.host);
    if (refHost !== hostWithoutPort) return null;

    const firstSegment = refUrl.pathname.split("/").filter(Boolean)[0];
    if (!firstSegment) return null;

    return getSchoolByDomain(firstSegment);
  } catch {
    return null;
  }
}

export type HostContext =
  | { kind: "platform" }
  | { kind: "tenant"; school: { id: string; slug: string } }
  | { kind: "unknown" };

function extractHostFromHeaders(h: Headers): string {
  const forwarded = h.get("x-forwarded-host");
  return (forwarded?.split(",")[0] || h.get("host") || "").trim();
}

export async function resolveHostContext(req?: Request): Promise<HostContext> {
  const h = req ? req.headers : await headers();
  const rawHost = extractHostFromHeaders(h);
  if (!rawHost) return { kind: "unknown" };

  const hostWithoutPort = stripHostPortAndWww(rawHost);

  // localhost, 127.0.0.1, ROOT_DOMAIN, www.ROOT_DOMAIN
  if (isRootHost(hostWithoutPort)) {
    return { kind: "platform" };
  }

  // Subdomain ya custom domain -> active school resolve karo
  const school = await getSchoolByDomain(rawHost);
  if (!school) {
    return { kind: "unknown" };
  }

  return {
    kind: "tenant",
    school: { id: school.id, slug: school.slug },
  };
}
