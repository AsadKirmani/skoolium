import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import SettingsForm from "@/components/admin/settings/settings-form";
import { FormSkeleton } from "@/components/admin/shared";

async function AdminSettingsContent() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (session.role !== "school_admin") {
    redirect("/admin");
  }

  return <SettingsForm />;
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<FormSkeleton fields={5} />}>
      <AdminSettingsContent />
    </Suspense>
  );
}