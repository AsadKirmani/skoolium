import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import NoticesManager from "@/components/admin/notices-manager";
import { Suspense } from "react";

async function AdminNoticesContent() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Notice Board CMS</h1>
        <p className="text-sm text-slate-500">
          Publish, unpublish, or remove circulars shown on your school homepage.
        </p>
      </div>
      <NoticesManager />
    </div>
  );
}

export default function AdminNoticesPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-slate-500">Loading Notices...</div>
      }
    >
      <AdminNoticesContent />
    </Suspense>
  );
}
