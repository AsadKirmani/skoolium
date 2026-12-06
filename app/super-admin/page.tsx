import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  FiGrid,
  FiGlobe,
  FiUsers,
  FiLayers,
  FiArrowRight,
  FiExternalLink,
} from "react-icons/fi";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000";
const PROTOCOL = ROOT_DOMAIN.startsWith("localhost") ? "http" : "https";

async function SuperAdminOverviewContent() {
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    redirect("/login");
  }

  const [schools, enquiriesRows] = await Promise.all([
    db.orm.public.Schools.orderBy((s) => s.createdAt.desc()).all(),
    db.orm.public.AdmissionEnquiries.select("id").all(),
  ]);

  const totalSchools = schools.length;
  const activeSchools = schools.filter((s) => s.isActive).length;
  const customDomainCount = schools.filter((s) => Boolean(s.customDomain)).length;
  const totalEnquiries = enquiriesRows.length;

  const k12Count = schools.filter((s) => s.schoolType === "k12").length;
  const preschoolCount = schools.filter((s) => s.schoolType === "preschool").length;
  const collegeCount = schools.filter((s) => s.schoolType === "college").length;

  const recentSchools = schools.slice(0, 5);

  const cards = [
    {
      title: "Total Institutions",
      value: totalSchools,
      subtext: `${activeSchools} active • ${totalSchools - activeSchools} suspended`,
      icon: FiGrid,
    },
    {
      title: "Institution Split",
      value: `${k12Count} / ${preschoolCount} / ${collegeCount}`,
      subtext: "K–12 / Preschool / College",
      icon: FiLayers,
    },
    {
      title: "Custom Domains",
      value: customDomainCount,
      subtext: `${totalSchools - customDomainCount} on demo path`,
      icon: FiGlobe,
    },
    {
      title: "Platform Enquiries",
      value: totalEnquiries,
      subtext: "Total leads across all tenants",
      icon: FiUsers,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Skoolium Platform
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
            Super Admin Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Overview of all onboarded institutions, domains, and admission activity.
          </p>
        </div>

        <Link
          href="/super-admin/schools"
          className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-xs font-semibold hover:bg-slate-800 w-fit"
        >
          <span>Manage All Schools</span>
          <FiArrowRight />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {card.title}
                  </p>
                  <p className="text-2xl font-bold text-slate-900 mt-2">
                    {card.value}
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs text-slate-500">{card.subtext}</p>
            </div>
          );
        })}
      </div>

      {/* Recently Onboarded Institutions */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Recently Onboarded Institutions
          </h2>
          <Link
            href="/super-admin/schools"
            className="text-xs font-semibold text-slate-700 hover:underline inline-flex items-center gap-1"
          >
            View All <FiArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Institution</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Live URL</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {recentSchools.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-8 text-center text-slate-400"
                  >
                    No institutions onboarded yet.
                  </td>
                </tr>
              ) : (
                recentSchools.map((school) => {
                  const liveUrl = school.customDomain
                    ? `https://${school.customDomain}`
                    : `${PROTOCOL}://${ROOT_DOMAIN}/${school.slug}`;
                  const displayUrl =
                    school.customDomain || `${ROOT_DOMAIN}/${school.slug}`;

                  return (
                    <tr key={school.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 font-semibold text-slate-900">
                        {school.name}
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {school.schoolType}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <a
                          href={liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-mono text-blue-600 hover:underline"
                        >
                          {displayUrl}
                          <FiExternalLink />
                        </a>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                            school.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {school.isActive ? "Active" : "Suspended"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function SuperAdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-slate-500">Loading dashboard...</div>
      }
    >
      <SuperAdminOverviewContent />
    </Suspense>
  );
}