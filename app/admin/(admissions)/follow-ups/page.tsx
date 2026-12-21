import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { FollowUpsManager } from "@/components/admin/admissions/follow-ups-manager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Parent Follow-ups | Admissions Desk",
};

export default async function FollowUpsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!hasPermission(session.role, "crm.enquiries.view_all")) {
    redirect("/admin");
  }

  return <FollowUpsManager />;
}