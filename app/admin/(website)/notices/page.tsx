import { requireAdminPage } from "@/lib/guards";
import { NoticesManager } from "@/components/admin/website/notices/notices-manager";

export default async function AdminNoticesPage() {
  await requireAdminPage({ permission: "cms.content.view" });

  return <NoticesManager />;
}