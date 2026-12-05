import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FiUsers, FiFileText, FiImage, FiArrowRight } from "react-icons/fi";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

async function AdminOverviewContent() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (!session.schoolId && session.role === "super_admin") {
    redirect("/super-admin/schools");
  }

  const schoolId = session.schoolId!;

  const [school, leadsRes, liveNoticesRes, galleryRes] = await Promise.all([
    db.orm.public.Schools.where({ id: schoolId }).first(),
    db.orm.public.AdmissionEnquiries.where({ schoolId }).count(),
    db.orm.public.Notices.where({ schoolId, isPublished: true }).count(),
    db.orm.public.GalleryItems.where({ schoolId }).count(),
  ]);

  const leadsCount = Number(leadsRes ?? leadsRes ?? 0);
  const liveNoticesCount = Number(liveNoticesRes ?? liveNoticesRes ?? 0);
  const galleryCount = Number(galleryRes ?? galleryRes ?? 0);

  const cards = [
    {
      title: "Admission Enquiries",
      value: leadsCount ?? 0,
      href: "/admin/crm",
      cta: "Open CRM Pipeline",
      icon: FiUsers,
    },
    {
      title: "Live Notices",
      value: liveNoticesCount ?? 0,
      href: "/admin/cms/notices",
      cta: "Manage Notices",
      icon: FiFileText,
    },
    {
      title: "Gallery Photos",
      value: galleryCount ?? 0,
      href: "/admin/cms/gallery",
      cta: "Manage Gallery",
      icon: FiImage,
    },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {school?.name ?? "School Workspace"}
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
            Dashboard Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Quick snapshot of admissions and published website content.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {card.title}
                  </p>
                  <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
                    {card.value}
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <Link
                href={card.href}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:underline w-fit"
              >
                <span>{card.cta}</span>
                <FiArrowRight />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-slate-500">Loading dashboard...</div>
      }
    >
      <AdminOverviewContent />
    </Suspense>
  );
}
