import { hasPermission } from "@/lib/permissions";
import { requireAdminPage } from "@/lib/guards";
import { AchievementsManager } from "@/components/admin/website/achievements/achievements-manager";

export default async function AchievementsPage() {
  const { session, tenantDb } = await requireAdminPage({
    permission: "cms.content.view",
    module: "achievements",
  });

  const items = await tenantDb.orm.public.Achievements.select(
    "id",
    "groupLabel",
    "session",
    "studentName",
    "scoreOrTitle",
    "rankBadge",
    "imageUrl",
    "displayOrder",
    "isPublished"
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