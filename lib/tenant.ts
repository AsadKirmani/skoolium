import { cache } from "react";
import { notFound } from "next/navigation";
import { eq, and, or } from "drizzle-orm";
import { db } from "@/db";
import { schools, type EnabledModules } from "@/db/schema";

const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000")
  .toLowerCase()
  .trim();

export type SchoolModuleKey = keyof EnabledModules;

/**
 * Normalizes a domain param (from `[domain]`) or host header:
 * - lowercases & trims
 * - strips port (`:3000`) and leading `www.`
 * - extracts subdomain if `<slug>.<rootDomain>` is passed
 */
export function normalizeDomainInput(rawDomain: string): string | null {
  const cleaned = decodeURIComponent(rawDomain || "")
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
    // Reject nested/reserved platform hosts
    if (!slugPart || slugPart.includes(".") || slugPart === "admin" || slugPart === "super-admin" || slugPart === "api") {
      return null;
    }
    return slugPart;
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

  const [school] = await db
    .select()
    .from(schools)
    .where(
      and(
        eq(schools.isActive, true),
        or(eq(schools.slug, normalized), eq(schools.customDomain, normalized))
      )
    )
    .limit(1);

  return school ?? null;
});

/**
 * Resolves an active school and calls `notFound()` if missing, inactive,
 * or if the requested feature flag in `enabledModules` is disabled.
 */
export async function requireTenantPage(
  rawDomain: string,
  requiredModule?: SchoolModuleKey
) {
  const school = await getSchoolByDomain(rawDomain);
  if (!school) {
    notFound();
  }

  if (requiredModule && !school.enabledModules[requiredModule]) {
    notFound();
  }

  return school;
}