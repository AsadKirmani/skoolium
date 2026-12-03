import { cache } from "react";
import { eq, or, and } from "drizzle-orm";
import { db } from "@/db";
import { schools } from "@/db/schema";

export const getSchoolByDomain = cache(async (domainOrSlug: string) => {
  const cleanKey = decodeURIComponent(domainOrSlug).toLowerCase().trim();

  const [school] = await db
    .select()
    .from(schools)
    .where(
      and(
        eq(schools.isActive, true),
        or(eq(schools.slug, cleanKey), eq(schools.customDomain, cleanKey))
      )
    )
    .limit(1);

  return school ?? null;
});