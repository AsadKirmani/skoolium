import { requireAdminPage } from "@/lib/guards";
import { AboutManager } from "@/components/admin/website/about/about-manager";

export default async function AboutCmsPage() {
  await requireAdminPage({ permission: "cms.content.view" });

  return <AboutManager />;
}