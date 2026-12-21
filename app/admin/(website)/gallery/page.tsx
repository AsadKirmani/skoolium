import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { GalleryManager } from "@/components/admin/website/gallery/gallery-manager";

export default async function AdminGalleryPage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "cms_manager"].includes(session.role)) {
    redirect("/admin");
  }

  return <GalleryManager />;
}