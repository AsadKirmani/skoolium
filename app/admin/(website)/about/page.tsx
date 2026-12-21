import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AboutManager } from "@/components/admin/website/about/about-manager";

export default async function AboutCmsPage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "cms_manager"].includes(session.role)) {
    redirect("/admin");
  }

  return <AboutManager />;
}