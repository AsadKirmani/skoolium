import { redirect } from "next/navigation";
import { controlDb, getTenantDb } from "@/lib/prisma/resolver";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import { AchievementsManager } from "@/components/admin/website/achievements/achievements-manager";

export default async function AchievementsPage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!hasPermission(session.role, "cms.content.view")) {
    redirect("/admin");
  }

  const school = await controlDb.orm.public.Schools.select(
    "schoolType",
    "enabledModules",
    "tenantKey",
    "dbConnectionRef",
    "provisioningStatus",
    "isActive",
  )
    .where({ id: session.schoolId })
    .first();

  if (
    !school ||
    !school.isActive ||
    school.provisioningStatus !== "active" ||
    !school.dbConnectionRef
  ) {
    redirect("/admin");
  }

  const modules = sanitizeEnabledModules(
    school.schoolType as SchoolType,
    (school.enabledModules ?? {}) as Partial<EnabledModules>,
  );

  if (!modules.achievements) {
    redirect("/admin");
  }

  const tenantDb = getTenantDb(school.tenantKey, school.dbConnectionRef);

  const items = await tenantDb.orm.public.Achievements.select(
    "id",
    "groupLabel",
    "session",
    "studentName",
    "scoreOrTitle",
    "rankBadge",
    "imageUrl",
    "displayOrder",
  )
    .orderBy([(a) => a.displayOrder.asc(), (a) => a.createdAt.desc()])
    .all();

  return (
    <AchievementsManager
      initialItems={items}
      canDelete={hasPermission(session.role, "cms.content.delete")}
    />
  );
}