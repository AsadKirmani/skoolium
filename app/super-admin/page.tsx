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
import { ROOT_DOMAIN, PROTOCOL } from "@/lib/url-helpers";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

function SuperAdminSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-16 rounded-xl bg-muted/60" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-xl border border-border bg-card"
          />
        ))}
      </div>
      <div className="h-72 rounded-xl border border-border bg-card" />
    </div>
  );
}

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
  const customDomainCount = schools.filter((s) =>
    Boolean(s.customDomain),
  ).length;
  const totalEnquiries = enquiriesRows.length;

  const k12Count = schools.filter((s) => s.schoolType === "k12").length;
  const preschoolCount = schools.filter(
    (s) => s.schoolType === "preschool",
  ).length;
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
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Skoolium Platform
          </span>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Super Admin Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Overview of all onboarded institutions, domains, and admission
            activity.
          </p>
        </div>

        <Link
          href="/super-admin/schools"
          className={buttonVariants({ size: "sm", className: "w-fit gap-2" })}
        >
          <span>Manage All Schools</span>
          <FiArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-2xs sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {card.title}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-foreground">
                    {card.value}
                  </p>
                </div>
                <div className="shrink-0 rounded-lg bg-primary/10 p-2.5 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{card.subtext}</p>
            </div>
          );
        })}
      </div>

      {/* Recently Onboarded Institutions */}
      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-2xs">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-sm font-bold text-foreground">
            Recently Onboarded Institutions
          </h2>
          <Link
            href="/super-admin/schools"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <span>View All</span>
            <FiArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-semibold">Institution</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Live URL</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentSchools.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-8 text-center text-muted-foreground"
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
                    <tr
                      key={school.id}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className="px-5 py-3 font-semibold text-foreground">
                        {school.name}
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground">
                          {school.schoolType}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <a
                          href={liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 font-mono text-xs text-primary hover:underline"
                        >
                          <span>{displayUrl}</span>
                          <FiExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            school.isActive
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : "bg-destructive/10 text-destructive"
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
    <Suspense fallback={<SuperAdminSkeleton />}>
      <SuperAdminOverviewContent />
    </Suspense>
  );
}
