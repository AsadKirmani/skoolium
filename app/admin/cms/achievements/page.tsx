import { redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { achievements } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { AchievementsManager } from "@/components/admin/achievements-manager";

export default async function AchievementsPage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "clerk"].includes(session.role)) {
    redirect("/admin");
  }

  const items = await db
    .select({
      id: achievements.id,
      groupLabel: achievements.groupLabel,
      session: achievements.session,
      studentName: achievements.studentName,
      scoreOrTitle: achievements.scoreOrTitle,
      rankBadge: achievements.rankBadge,
      imageUrl: achievements.imageUrl,
      displayOrder: achievements.displayOrder,
    })
    .from(achievements)
    .where(eq(achievements.schoolId, session.schoolId))
    .orderBy(asc(achievements.displayOrder), desc(achievements.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Achievements &amp; Toppers
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage board toppers, sports winners, and student honours grouped by category and session.
        </p>
      </div>

      <AchievementsManager
        initialItems={items}
        canDelete={session.role === "school_admin"}
      />
    </div>
  );
}