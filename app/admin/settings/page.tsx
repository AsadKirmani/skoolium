import { Suspense } from "react";
import { requireAdminPage } from "@/lib/guards";
import SettingsForm from "@/components/admin/settings/settings-form";
import { FormSkeleton } from "@/components/admin/shared";

async function AdminSettingsContent() {
  await requireAdminPage({ permission: "school.profile.edit" });

  return <SettingsForm />;
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<FormSkeleton fields={5} />}>
      <AdminSettingsContent />
    </Suspense>
  );
}
