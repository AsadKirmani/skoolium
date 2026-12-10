import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { AchievementsManager } from "@/components/admin/achievements/achievements-manager";

export default async function AchievementsPage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "cms_manager"].includes(session.role)) {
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