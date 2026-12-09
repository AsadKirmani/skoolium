import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  FiUsers,
  FiClock,
  FiFileText,
  FiBookOpen,
  FiArrowRight,
  FiExternalLink,
  FiPhone,
  FiMessageCircle,
  FiPlus,
  FiSettings,
  FiImage,
} from "react-icons/fi";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import {
  MODULE_LABELS,
  sanitizeEnabledModules,
} from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import { getEndOfTodayIst } from "@/lib/date-utils";

export const dynamic = "force-dynamic";

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000";
const PROTOCOL = ROOT_DOMAIN.startsWith("localhost") ? "http" : "https";

function buildLiveSiteUrl(
  customDomain: string | null | undefined,
  slug: string | null | undefined,
): string | null {
  if (customDomain) {
    const cleanHost = customDomain
      .replace(/^https?:\/\//i, "")
      .split("/")[0]
      .trim();
    if (cleanHost) return `https://${cleanHost}`;
  }
  if (slug) {
    return `${PROTOCOL}://${ROOT_DOMAIN}/${encodeURIComponent(slug)}`;
  }
  return null;
}

async function AdminOverviewContent() {
  const session = await getSession();
  if (!session) redirect("/login");

  if (session.role === "super_admin") {
    if (session.schoolId === null) {
      redirect("/super-admin");
    }
    redirect("/login");
  }

  if (!session.schoolId) {
    redirect("/login");
  }

  const schoolId = session.schoolId;
  const role = session.role;

  const school = await db.orm.public.Schools.select(
    "id",
    "name",
    "slug",
    "customDomain",
    "schoolType",
    "isActive",
    "enabledModules",
  )
    .where({ id: schoolId })
    .first();

  if (!school || !school.isActive) {
    redirect("/login");
  }

  const schoolType = school.schoolType as SchoolType;
  const enabledModules = sanitizeEnabledModules(
    schoolType,
    (school.enabledModules ?? {}) as Partial<EnabledModules>,
  );

  const canAccessCrm =
    (role === "school_admin" || role === "crm_manager") &&
    enabledModules.admissionCrm;
  const canAccessCms = role === "school_admin" || role === "cms_manager";
  const isSchoolAdmin = role === "school_admin";

  const [allEnquiries, publishedNotices, programsRows, galleryRows] =
    await Promise.all([
      canAccessCrm
        ? db.orm.public.AdmissionEnquiries.select(
            "id",
            "studentName",
            "parentName",
            "phone",
            "classApplyingFor",
            "nextFollowUpAt",
            "createdAt",
          )
            .where({ schoolId })
            .orderBy((e) => e.createdAt.desc())
            .all()
        : Promise.resolve([]),
      canAccessCms
        ? db.orm.public.Notices.select(
            "id",
            "title",
            "category",
            "noticeDate",
            "createdAt",
          )
            .where({ schoolId, isPublished: true })
            .orderBy((n) => n.createdAt.desc())
            .all()
        : Promise.resolve([]),
      canAccessCms
        ? db.orm.public.Programs.select("id")
            .where({ schoolId, isPublished: true })
            .all()
        : Promise.resolve([]),
      canAccessCms
        ? db.orm.public.GalleryItems.select("id")
            .where({ schoolId, isPublished: true })
            .all()
        : Promise.resolve([]),
    ]);

  const now = new Date();
  const endOfToday = getEndOfTodayIst(now);

  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const newThisWeek = allEnquiries.filter(
    (e) => new Date(e.createdAt) >= sevenDaysAgo,
  ).length;

  const dueFollowUps = allEnquiries
    .filter((e) => e.nextFollowUpAt && new Date(e.nextFollowUpAt) <= endOfToday)
    .sort(
      (a, b) =>
        new Date(a.nextFollowUpAt!).getTime() -
        new Date(b.nextFollowUpAt!).getTime(),
    );

  const priorityLeads =
    dueFollowUps.length > 0
      ? dueFollowUps.slice(0, 5)
      : allEnquiries.slice(0, 5);

  const recentNotices = publishedNotices.slice(0, 4);
  const liveUrl = buildLiveSiteUrl(school.customDomain, school.slug);
  const programsLabel = MODULE_LABELS[schoolType]?.programs ?? "Programs";

  const cards = [
    ...(canAccessCrm
      ? [
          {
            title: "Total Enquiries",
            value: allEnquiries.length,
            subtext: `+${newThisWeek} in last 7 days`,
            href: "/admin/crm",
            cta: "Open CRM",
            icon: FiUsers,
            highlight: false,
          },
          {
            title: "Due Follow-ups",
            value: dueFollowUps.length,
            subtext:
              dueFollowUps.length > 0
                ? "Needs attention today"
                : "All caught up for today",
            href: "/admin/crm",
            cta: "View Follow-ups",
            icon: FiClock,
            highlight: dueFollowUps.length > 0,
          },
        ]
      : []),
    ...(canAccessCms
      ? [
          {
            title: "Live Notices",
            value: publishedNotices.length,
            subtext: `${galleryRows.length} gallery photos live`,
            href: "/admin/cms/notices",
            cta: "Manage Notices",
            icon: FiFileText,
            highlight: false,
          },
          {
            title: programsLabel,
            value: programsRows.length,
            subtext: "Published on website",
            href: "/admin/cms/programs",
            cta: `Manage ${programsLabel}`,
            icon: FiBookOpen,
            highlight: false,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {school.name}
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
            Dashboard Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {canAccessCrm && canAccessCms
              ? "Today's follow-ups, admission pipeline, and website shortcuts."
              : canAccessCrm
                ? "Today's follow-ups and admission pipeline overview."
                : "Website content status and publishing shortcuts."}
          </p>
        </div>

        {liveUrl && (
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 px-4 py-2 rounded-lg hover:bg-slate-800 w-fit"
          >
            <span>Visit Live Site</span>
            <FiExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {/* Role-Scoped KPI Cards */}
      {cards.length > 0 && (
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            cards.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-2"
          } gap-4`}
        >
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className={`bg-white border rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs ${
                  card.highlight
                    ? "border-amber-300 bg-amber-50/30"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {card.title}
                    </p>
                    <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
                      {card.value}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{card.subtext}</p>
                  </div>
                  <div
                    className={`p-2.5 rounded-lg shrink-0 ${
                      card.highlight
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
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
      )}

      {/* Main Content Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (2 cols): Urgent Follow-ups / Recent Enquiries (CRM-authorized roles only) */}
        {canAccessCrm && (
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {dueFollowUps.length > 0
                    ? "Due & Overdue Follow-ups"
                    : "Recent Admission Enquiries"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {dueFollowUps.length > 0
                    ? "Parents waiting for a callback today."
                    : "Latest enquiries received across all sources."}
                </p>
              </div>
              <Link
                href="/admin/crm"
                className="text-xs font-semibold text-slate-700 hover:underline inline-flex items-center gap-1"
              >
                Open CRM <FiArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-200 flex-1">
              {priorityLeads.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-400">
                  No enquiries yet. Share your admission page or add a walk-in
                  lead.
                </div>
              ) : (
                priorityLeads.map((lead) => {
                  const dialPhone = lead.phone.replace(/[^0-9+]/g, "");
                  const cleanPhone = lead.phone.replace(/\D/g, "").slice(-10);
                  const isOverdue =
                    lead.nextFollowUpAt && new Date(lead.nextFollowUpAt) < now;

                  return (
                    <div
                      key={lead.id}
                      className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/60"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {lead.studentName}
                          </p>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {lead.classApplyingFor}
                          </span>
                          {isOverdue && (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-red-50 text-red-700">
                              Overdue
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {lead.parentName} • {lead.phone}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {dialPhone && (
                          <a
                            href={`tel:${dialPhone}`}
                            className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100"
                          >
                            <FiPhone className="w-3.5 h-3.5" /> Call
                          </a>
                        )}
                        {cleanPhone.length === 10 && (
                          <a
                            href={`https://wa.me/91${cleanPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          >
                            <FiMessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Right / Full-width for CMS-only: Role-Scoped Quick Actions + Recent Notices */}
        <div
          className={`${
            canAccessCrm ? "space-y-6" : "lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6"
          }`}
        >
          {/* Quick Actions */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-slate-900">Quick Actions</h2>
            <div className="grid grid-cols-1 gap-2">
              {canAccessCrm && (
                <Link
                  href="/admin/crm"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <span className="inline-flex items-center gap-2">
                    <FiPlus className="w-4 h-4 text-slate-500" /> Add Walk-in
                    Enquiry
                  </span>
                  <FiArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </Link>
              )}
              {canAccessCms && (
                <>
                  <Link
                    href="/admin/cms/notices"
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FiFileText className="w-4 h-4 text-slate-500" /> Post New
                      Notice
                    </span>
                    <FiArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </Link>
                  <Link
                    href="/admin/cms/gallery"
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FiImage className="w-4 h-4 text-slate-500" /> Upload
                      Gallery Photo
                    </span>
                    <FiArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </Link>
                </>
              )}
              {isSchoolAdmin && (
                <Link
                  href="/admin/settings"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <span className="inline-flex items-center gap-2">
                    <FiSettings className="w-4 h-4 text-slate-500" /> Website
                    Theme &amp; Settings
                  </span>
                  <FiArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </Link>
              )}
            </div>
          </div>

          {/* Recent Notices (CMS-authorized roles only) */}
          {canAccessCms && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden h-fit">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Recent Notices
                </h2>
                <Link
                  href="/admin/cms/notices"
                  className="text-xs font-semibold text-slate-600 hover:underline"
                >
                  All
                </Link>
              </div>
              <div className="divide-y divide-slate-200">
                {recentNotices.length === 0 ? (
                  <p className="px-5 py-6 text-xs text-slate-400 text-center">
                    No published notices yet.
                  </p>
                ) : (
                  recentNotices.map((notice) => (
                    <div key={notice.id} className="px-5 py-3">
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {notice.title}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {notice.category} • {notice.noticeDate}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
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