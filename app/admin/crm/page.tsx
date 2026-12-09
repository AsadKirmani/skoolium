import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import CrmBoard from "@/components/admin/crm/crm-board";

async function AdminCrmContent() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admission CRM</h1>
        <p className="text-sm text-slate-500">
          Track enquiries, update pipeline stages, and follow up.
        </p>
      </div>
      <CrmBoard />
    </div>
  );
}

export default function AdminCrmPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Loading CRM...</div>}>
      <AdminCrmContent />
    </Suspense>
  );
}