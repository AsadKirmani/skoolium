import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import CrmBoard from "@/components/admin/admissions/admissions-board";
import { TableSkeleton } from "@/components/admin/shared";

async function AdminCrmContent() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!["school_admin", "crm_manager"].includes(session.role)) {
    redirect("/admin");
  }

  return <CrmBoard />;
}

export default function AdminCrmPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} columns={6} />}>
      <AdminCrmContent />
    </Suspense>
  );
}