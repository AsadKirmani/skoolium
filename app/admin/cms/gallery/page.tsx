import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import GalleryManager from "@/components/admin/gallery-manager";

async function AdminGalleryContent() {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Photo Gallery CMS</h1>
        <p className="text-sm text-slate-500">
          Add or remove campus and event photos displayed on your school website.
        </p>
      </div>
      <GalleryManager />
    </div>
  );
}

export default function AdminGalleryPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-500">Loading gallery...</div>}>
      <AdminGalleryContent />
    </Suspense>
  );
}