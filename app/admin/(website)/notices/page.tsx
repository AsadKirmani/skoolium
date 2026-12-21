import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { NoticesManager } from "@/components/admin/website/notices/notices-manager";

export default async function AdminNoticesPage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "cms_manager"].includes(session.role)) {
    redirect("/admin");
  }

  return <NoticesManager />;
}