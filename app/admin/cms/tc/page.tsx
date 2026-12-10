import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { isModuleAllowedForType } from "@/lib/institution-capabilities";
import { TcManager } from "@/components/admin/tc/tc-manager";

export default async function AdminTcPage() {
  const session = await getSession();

  if (!session || !session.schoolId || !session.schoolType) {
    redirect("/login");
  }

  if (
    !["school_admin", "cms_manager"].includes(session.role) ||
    !isModuleAllowedForType(session.schoolType, "tcVerification")
  ) {
    redirect("/admin");
  }

  return <TcManager />;
}