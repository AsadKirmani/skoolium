import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { EnquiryRegisterManager } from "@/components/admin/admissions/enquiry-register-manager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Enquiry Register | Admissions Desk",
};

export default async function EnquiryRegisterPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!hasPermission(session.role, "crm.enquiries.export")) {
    redirect("/admin");
  }

  return <EnquiryRegisterManager />;
}