import { Suspense } from "react";
import { requireAdminPage } from "@/lib/guards";
import CrmBoard from "@/components/admin/admissions/admissions-board";
import { TableSkeleton } from "@/components/admin/shared";

async function AdminCrmContent() {
  await requireAdminPage({
    permission: "crm.enquiries.view_all",
    module: "admissionCrm",
  });

  return <CrmBoard />;
}

export default function AdminCrmPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} columns={6} />}>
      <AdminCrmContent />
    </Suspense>
  );
}
