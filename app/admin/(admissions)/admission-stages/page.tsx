import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { StagesManager } from "@/components/admin/admissions/stages-manager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admission Stages | Admissions Desk",
};

export default async function AdmissionStagesPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!hasPermission(session.role, "crm.stages.manage")) {
    redirect("/admin");
  }

  return <StagesManager />;
}