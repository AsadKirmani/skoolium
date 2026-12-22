import { requireAdminPage } from "@/lib/guards";
import { GalleryManager } from "@/components/admin/website/gallery/gallery-manager";

export default async function AdminGalleryPage() {
  await requireAdminPage({ permission: "cms.content.view" });

  return <GalleryManager />;
}
