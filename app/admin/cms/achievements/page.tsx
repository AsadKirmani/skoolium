import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { sanitizeEnabledModules } from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import { AchievementsManager } from "@/components/admin/achievements/achievements-manager";

export default async function AchievementsPage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "cms_manager"].includes(session.role)) {
    redirect("/admin");
  }

  const school = await db.orm.public.Schools.select(
    "schoolType",
    "enabledModules",
  )
    .where({ id: session.schoolId })
    .first();

  if (!school) {
    redirect("/admin");
  }

  const modules = sanitizeEnabledModules(
    school.schoolType as SchoolType,
    (school.enabledModules ?? {}) as Partial<EnabledModules>,
  );

  if (!modules.achievements) {
    redirect("/admin");
  }

  const items = await db.orm.public.Achievements.select(
    "id",
    "groupLabel",
    "session",
    "studentName",
    "scoreOrTitle",
    "rankBadge",
    "imageUrl",
    "displayOrder",
  )
    .where({ schoolId: session.schoolId })
    .orderBy([(a) => a.displayOrder.asc(), (a) => a.createdAt.desc()])
    .all();

  return (
    <AchievementsManager
      initialItems={items}
      canDelete={session.role === "school_admin"}
    />
  );
}