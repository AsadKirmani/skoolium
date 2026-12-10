import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { AchievementsManager } from "@/components/admin/achievements-manager";

export default async function AchievementsPage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "cms-manager"].includes(session.role)) {
    redirect("/admin");
  }

  const items = await db.orm.public.Achievements
    .select(
      "id",
      "groupLabel",
      "session",
      "studentName",
      "scoreOrTitle",
      "rankBadge",
      "imageUrl",
      "displayOrder"
    )
    .where({ schoolId: session.schoolId })
    .orderBy([(a) => a.displayOrder.asc(), (a) => a.createdAt.desc()])
    .all();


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