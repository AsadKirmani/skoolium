import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import SettingsForm from "@/components/admin/settings/settings-form";
import { Suspense } from "react";

async function AdminSettingsContent() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">School Settings</h1>
        <p className="text-sm text-slate-500">
          Customize your public website branding, timings, and active modules.
        </p>
      </div>
      <SettingsForm />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Loading Settings...</div>}>
      <AdminSettingsContent />
    </Suspense>
  );
}