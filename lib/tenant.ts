import { cache } from "react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { and } from "@prisma/orm-postgres/orm-client";
import { controlDb, getTenantDb, type TenantDb } from "@/lib/prisma/resolver";
import {
  isSchoolModuleActive,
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

const PLAIN_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

function extractTrustedHost(h: Headers): string {
  const trustProxyHeaders =
    process.env.VERCEL === "1" || process.env.TRUST_PROXY_HEADERS === "true";

  if (trustProxyHeaders) {
    const forwarded = h.get("x-forwarded-host");
    if (forwarded) {
      const hops = forwarded
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);
      if (hops.length > 0) return hops[hops.length - 1];
    }
  }

  return (h.get("host") || "").trim();
}

export function normalizeDomainInput(rawDomain: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawDomain || "");
  } catch {
    return null;
  }

  const rawTrimmed = decoded.trim().toLowerCase();
  if (!rawTrimmed || rawTrimmed.length > 253) return null;

  const rootHost = stripHostPortAndWww(ROOT_DOMAIN);

  // Plain tenant slug (e.g. from /[domain] path routing or Referer first segment)
  if (PLAIN_SLUG_REGEX.test(rawTrimmed)) {
    if (
      rawTrimmed.length > 63 ||
      rawTrimmed === rootHost ||
      isLocalHost(rawTrimmed) ||
      RESERVED_SLUGS.has(rawTrimmed)
    ) {
      return null;
    }
    return rawTrimmed;
  }

  // Hostnames/domains must not contain schemes, paths, queries, fragments, credentials, or spaces
  if (/[/?#@\s\\]/.test(rawTrimmed)) return null;

  const cleaned = stripHostPortAndWww(rawTrimmed);
  if (!cleaned || cleaned.length > 253) return null;
  if (!/^[a-z0-9.-]+$/.test(cleaned)) return null;

  if (cleaned === rootHost || isLocalHost(cleaned)) {
    return null;
  }

  if (cleaned.endsWith(`.${rootHost}`)) {
    const slugPart = cleaned.slice(0, -(rootHost.length + 1));
    if (
      !slugPart ||
      slugPart.length > 63 ||
      !PLAIN_SLUG_REGEX.test(slugPart) ||
      RESERVED_SLUGS.has(slugPart)
    ) {
      return null;
    }
    return slugPart;
  }

  return cleaned;
}

export const getSchoolWithTenantDb = cache(async (rawDomain: string) => {
  const normalized = normalizeDomainInput(rawDomain);
  if (!normalized) return null;

  const row = await controlDb.orm.public.Schools.select(
    "id",
    "name",
    "slug",
    "customDomain",
    "tenantKey",
    "dbConnectionRef",
    "provisioningStatus",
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
        s.provisioningStatus.eq("active"),
        normalized.includes(".")
          ? s.customDomain.eq(normalized)
          : s.slug.eq(normalized),
      ),
    )
    .first();

  if (!row || !row.dbConnectionRef) return null;

  const tenantDb: TenantDb = getTenantDb(row.tenantKey, row.dbConnectionRef);
  const schoolType = row.schoolType as SchoolType;

  // dbConnectionRef strip kar diya taaki kabhi Client Component mein serialize na ho
  const { dbConnectionRef: _secret, ...safeSchool } = row;

  return {
    school: {
      ...safeSchool,
      schoolType,
      enabledModules: sanitizeEnabledModules(
        schoolType,
        (row.enabledModules ?? {}) as Partial<EnabledModules>,
      ),
      themeConfig: row.themeConfig as TenantThemeConfig,
      timings: (row.timings ?? {}) as SchoolTimings,
      disclosureInfo: (row.disclosureInfo ?? {}) as MandatoryDisclosureInfo,
      institutionContent: (row.institutionContent ?? {}) as InstitutionContent,
    },
    tenantDb,
  };
});

export const getSchoolByDomain = cache(async (rawDomain: string) => {
  const resolved = await getSchoolWithTenantDb(rawDomain);
  return resolved?.school ?? null;
});

export async function requireTenantPage(
  rawDomain: string,
  requiredModule?: SchoolModuleKey,
) {
  const resolved = await getSchoolWithTenantDb(rawDomain);
  if (!resolved) {
    notFound();
  }

  if (
    requiredModule &&
    !isSchoolModuleActive(
      resolved.school.schoolType,
      resolved.school.enabledModules,
      requiredModule,
    )
  ) {
    notFound();
  }

  return resolved;
}

export async function resolvePublicTenantFromRequest(req: Request) {
  const rawHost = extractTrustedHost(req.headers);
  if (!rawHost) return null;

  const hostWithoutPort = stripHostPortAndWww(rawHost);

  if (!isRootHost(hostWithoutPort)) {
    return getSchoolWithTenantDb(rawHost);
  }

  const referer = req.headers.get("referer");
  if (!referer) return null;

  try {
    const refUrl = new URL(referer);
    const refHost = stripHostPortAndWww(refUrl.host);
    if (refHost !== hostWithoutPort) return null;

    const firstSegment = refUrl.pathname.split("/").filter(Boolean)[0];
    if (!firstSegment) return null;

    return getSchoolWithTenantDb(firstSegment);
  } catch {
    return null;
  }
}

export type HostContext =
  | { kind: "platform" }
  | { kind: "tenant"; school: { id: string; slug: string } }
  | { kind: "unknown" };

export async function resolveHostContext(req?: Request): Promise<HostContext> {
  const h = req ? req.headers : await headers();
  const rawHost = extractTrustedHost(h);
  if (!rawHost) return { kind: "unknown" };

  const hostWithoutPort = stripHostPortAndWww(rawHost);

  if (isRootHost(hostWithoutPort)) {
    return { kind: "platform" };
  }

  const school = await getSchoolByDomain(rawHost);
  if (!school) {
    return { kind: "unknown" };
  }

  return {
    kind: "tenant",
    school: { id: school.id, slug: school.slug },
  };
}
