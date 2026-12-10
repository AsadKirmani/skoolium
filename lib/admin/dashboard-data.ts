import { db } from "@/prisma/db";
import { getEndOfTodayIst } from "@/lib/date-utils";
import { MODULE_LABELS } from "@/lib/institution-capabilities";
import type { SchoolType } from "@/lib/theme-tokens";
import type { EnabledModules } from "@/types/school";
import type {
  ActivityFeedItem,
  CmsManagerDashboardData,
  ContentTaskItem,
  CrmManagerDashboardData,
  ModuleHealthRow,
  MonthlyTrendPoint,
  PipelineStageMetric,
  PriorityLeadItem,
  SchoolAdminDashboardData,
} from "./dashboard-types";

export interface DashboardSchoolContext {
  id: string;
  name: string;
  schoolType: SchoolType;
  enabledModules: EnabledModules;
  liveSiteUrl: string | null;
  logoUrl: string | null;
  phone: string | null;
  address: string | null;
  institutionContent: unknown;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const LOST_STAGE_REGEX = /\b(lost|closed|drop|dropped|reject|rejected|not interested|cancel)\b/i;
const ADMITTED_STAGE_REGEX = /\b(admit|admitted|enroll|enrolled|won|confirm|confirmed|joined)\b/i;

function getIstDayBounds(now: Date) {
  const endOfTodayIst = getEndOfTodayIst(now);
  const startOfTodayIst = new Date(endOfTodayIst.getTime() - (DAY_MS - 1));
  return { startOfTodayIst, endOfTodayIst };
}

function getIstMonthKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

function buildLastSixMonthsTrend(
  enquiries: { createdAt: Date }[],
  now: Date,
): MonthlyTrendPoint[] {
  const counts = new Map<string, number>();
  for (const item of enquiries) {
    const key = getIstMonthKey(new Date(item.createdAt));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const currentParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "numeric",
  }).formatToParts(now);

  const baseYear = Number(
    currentParts.find((p) => p.type === "year")?.value ?? now.getFullYear(),
  );
  const baseMonth =
    Number(
      currentParts.find((p) => p.type === "month")?.value ?? now.getMonth() + 1,
    ) - 1;

  const points: MonthlyTrendPoint[] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(Date.UTC(baseYear, baseMonth - offset, 15));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("en-IN", {
      month: "short",
      timeZone: "UTC",
    }).format(d);
    points.push({ key, label, count: counts.get(key) ?? 0 });
  }

  return points;
}

function classifyStages(
  stages: { id: string; name: string; position: number; isFinal: boolean }[],
) {
  const stageMap = new Map(stages.map((s) => [s.id, s]));
  const firstStageId = stages[0]?.id ?? null;

  const lostIds = new Set<string>();
  const admittedIds = new Set<string>();
  const finalIds = new Set<string>();

  for (const stage of stages) {
    if (stage.isFinal) finalIds.add(stage.id);

    if (LOST_STAGE_REGEX.test(stage.name)) {
      lostIds.add(stage.id);
      finalIds.add(stage.id);
    } else if (ADMITTED_STAGE_REGEX.test(stage.name) || stage.isFinal) {
      admittedIds.add(stage.id);
    }
  }

  return { stageMap, firstStageId, lostIds, admittedIds, finalIds };
}

function formatLogAction(action: string): string {
  return action.replace(/_/g, " ");
}

function isAboutIncomplete(institutionContent: unknown): boolean {
  if (!institutionContent || typeof institutionContent !== "object") return true;
  const about = (institutionContent as Record<string, unknown>).about;
  if (!about || typeof about !== "object") return true;
  const record = about as Record<string, unknown>;
  const hasHistory =
    typeof record.history === "string" && record.history.trim().length > 0;
  const hasVision =
    typeof record.vision === "string" && record.vision.trim().length > 0;
  return !hasHistory || !hasVision;
}

/**
 * 1. School Admin Aggregator — Consolidated Institution Health (CRM + Enabled CMS)
 */
export async function getSchoolAdminDashboardData(
  ctx: DashboardSchoolContext,
): Promise<SchoolAdminDashboardData> {
  const schoolId = ctx.id;
  const { enabledModules, schoolType } = ctx;
  const now = new Date();
  const { startOfTodayIst, endOfTodayIst } = getIstDayBounds(now);
  const sevenDaysAgo = new Date(now.getTime() - 7 * DAY_MS);

  const [
    stages,
    enquiries,
    logs,
    notices,
    gallery,
    programs,
    faculty,
    achievements,
  ] = await Promise.all([
    enabledModules.admissionCrm
      ? db.orm.public.CrmStages.select("id", "name", "position", "isFinal")
          .where({ schoolId })
          .orderBy((s) => s.position.asc())
          .all()
      : Promise.resolve([]),
    enabledModules.admissionCrm
      ? db.orm.public.AdmissionEnquiries.select(
          "id",
          "stageId",
          "studentName",
          "classApplyingFor",
          "nextFollowUpAt",
          "createdAt",
        )
          .where({ schoolId })
          .orderBy((e) => e.createdAt.desc())
          .all()
      : Promise.resolve([]),
    enabledModules.admissionCrm
      ? db.orm.public.EnquiryLogs.select(
          "id",
          "enquiryId",
          "action",
          "remark",
          "createdAt",
        )
          .where({ schoolId })
          .orderBy((l) => l.createdAt.desc())
          .all()
      : Promise.resolve([]),
    db.orm.public.Notices.select(
      "id",
      "title",
      "category",
      "isPublished",
      "createdAt",
    )
      .where({ schoolId })
      .orderBy((n) => n.createdAt.desc())
      .all(),
    db.orm.public.GalleryItems.select(
      "id",
      "title",
      "isPublished",
      "createdAt",
    )
      .where({ schoolId })
      .orderBy((g) => g.createdAt.desc())
      .all(),
    enabledModules.programs
      ? db.orm.public.Programs.select("id", "title", "isPublished", "createdAt")
          .where({ schoolId })
          .orderBy((p) => p.createdAt.desc())
          .all()
      : Promise.resolve([]),
    enabledModules.faculty
      ? db.orm.public.Faculty.select("id", "name", "isPublished", "createdAt")
          .where({ schoolId })
          .orderBy((f) => f.createdAt.desc())
          .all()
      : Promise.resolve([]),
    enabledModules.achievements
      ? db.orm.public.Achievements.select(
          "id",
          "studentName",
          "isPublished",
          "createdAt",
        )
          .where({ schoolId })
          .orderBy((a) => a.createdAt.desc())
          .all()
      : Promise.resolve([]),
  ]);

  const { admittedIds, finalIds } = classifyStages(stages);
  const enquiryNameMap = new Map(enquiries.map((e) => [e.id, e.studentName]));

  let newThisWeek = 0;
  let overdueFollowUps = 0;
  let dueTodayFollowUps = 0;
  let admittedCount = 0;

  for (const enq of enquiries) {
    if (new Date(enq.createdAt) >= sevenDaysAgo) newThisWeek++;
    if (enq.stageId && admittedIds.has(enq.stageId)) admittedCount++;

    const isClosed = Boolean(enq.stageId && finalIds.has(enq.stageId));
    if (!isClosed && enq.nextFollowUpAt) {
      const followDate = new Date(enq.nextFollowUpAt);
      if (followDate < startOfTodayIst) {
        overdueFollowUps++;
      } else if (followDate <= endOfTodayIst) {
        dueTodayFollowUps++;
      }
    }
  }

  const conversionRatePct =
    enquiries.length > 0
      ? Math.round((admittedCount / enquiries.length) * 100)
      : 0;

  const programsLabel = MODULE_LABELS[schoolType]?.programs ?? "Programs";
  const facultyLabel = MODULE_LABELS[schoolType]?.faculty ?? "Faculty";

  const moduleHealth: ModuleHealthRow[] = [
    {
      key: "notices",
      label: "Notices",
      href: "/admin/cms/notices",
      published: notices.filter((n) => n.isPublished).length,
      draft: notices.filter((n) => !n.isPublished).length,
      total: notices.length,
    },
    {
      key: "gallery",
      label: "Gallery",
      href: "/admin/cms/gallery",
      published: gallery.filter((g) => g.isPublished).length,
      draft: gallery.filter((g) => !g.isPublished).length,
      total: gallery.length,
    },
    ...(enabledModules.programs
      ? [
          {
            key: "programs",
            label: programsLabel,
            href: "/admin/cms/programs",
            published: programs.filter((p) => p.isPublished).length,
            draft: programs.filter((p) => !p.isPublished).length,
            total: programs.length,
          },
        ]
      : []),
    ...(enabledModules.faculty
      ? [
          {
            key: "faculty",
            label: facultyLabel,
            href: "/admin/cms/faculty",
            published: faculty.filter((f) => f.isPublished).length,
            draft: faculty.filter((f) => !f.isPublished).length,
            total: faculty.length,
          },
        ]
      : []),
    ...(enabledModules.achievements
      ? [
          {
            key: "achievements",
            label: "Achievements",
            href: "/admin/cms/achievements",
            published: achievements.filter((a) => a.isPublished).length,
            draft: achievements.filter((a) => !a.isPublished).length,
            total: achievements.length,
          },
        ]
      : []),
  ];

  const publishedContent = moduleHealth.reduce((sum, m) => sum + m.published, 0);
  const draftContent = moduleHealth.reduce((sum, m) => sum + m.draft, 0);

  const recentCrmItems: ActivityFeedItem[] = logs.slice(0, 6).map((log) => ({
    id: `crm-${log.id}`,
    domain: "crm",
    title: `${enquiryNameMap.get(log.enquiryId) ?? "Enquiry"} — ${formatLogAction(log.action)}`,
    subtitle: log.remark,
    timestamp: new Date(log.createdAt).toISOString(),
    href: "/admin/crm",
  }));

  const recentCmsItems: ActivityFeedItem[] = [
    ...notices.slice(0, 4).map((n) => ({
      id: `notice-${n.id}`,
      domain: "cms" as const,
      title: n.title,
      subtitle: `Notice • ${n.isPublished ? "Published" : "Draft"}`,
      timestamp: new Date(n.createdAt).toISOString(),
      href: "/admin/cms/notices",
    })),
    ...gallery.slice(0, 3).map((g) => ({
      id: `gallery-${g.id}`,
      domain: "cms" as const,
      title: g.title,
      subtitle: `Gallery • ${g.isPublished ? "Published" : "Draft"}`,
      timestamp: new Date(g.createdAt).toISOString(),
      href: "/admin/cms/gallery",
    })),
  ];

  const recentActivity = [...recentCrmItems, ...recentCmsItems]
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    )
    .slice(0, 7);

  return {
    schoolName: ctx.name,
    liveSiteUrl: ctx.liveSiteUrl,
    crmEnabled: enabledModules.admissionCrm,
    kpis: {
      totalEnquiries: enquiries.length,
      newThisWeek,
      pendingFollowUps: overdueFollowUps + dueTodayFollowUps,
      overdueFollowUps,
      admittedCount,
      conversionRatePct,
      publishedContent,
      draftContent,
      publishedNotices: moduleHealth[0]?.published ?? 0,
    },
    monthlyTrend: enabledModules.admissionCrm
      ? buildLastSixMonthsTrend(enquiries, now)
      : [],
    moduleHealth,
    recentActivity,
  };
}

/**
 * 2. CMS Manager Aggregator — Website Operations ONLY (Zero CRM Queries)
 */
export async function getCmsManagerDashboardData(
  ctx: DashboardSchoolContext,
): Promise<CmsManagerDashboardData> {
  const schoolId = ctx.id;
  const { enabledModules, schoolType } = ctx;

  const [notices, gallery, programs, faculty, achievements, tcRecords] =
    await Promise.all([
      db.orm.public.Notices.select(
        "id",
        "title",
        "category",
        "isPublished",
        "createdAt",
      )
        .where({ schoolId })
        .orderBy((n) => n.createdAt.desc())
        .all(),
      db.orm.public.GalleryItems.select(
        "id",
        "title",
        "category",
        "imageUrl",
        "isPublished",
        "createdAt",
      )
        .where({ schoolId })
        .orderBy((g) => g.createdAt.desc())
        .all(),
      enabledModules.programs
        ? db.orm.public.Programs.select(
            "id",
            "title",
            "feeSummary",
            "isPublished",
            "createdAt",
          )
            .where({ schoolId })
            .orderBy((p) => p.createdAt.desc())
            .all()
        : Promise.resolve([]),
      enabledModules.faculty
        ? db.orm.public.Faculty.select(
            "id",
            "name",
            "photoUrl",
            "bio",
            "isPublished",
            "createdAt",
          )
            .where({ schoolId })
            .orderBy((f) => f.createdAt.desc())
            .all()
        : Promise.resolve([]),
      enabledModules.achievements
        ? db.orm.public.Achievements.select(
            "id",
            "studentName",
            "isPublished",
            "createdAt",
          )
            .where({ schoolId })
            .orderBy((a) => a.createdAt.desc())
            .all()
        : Promise.resolve([]),
      enabledModules.tcVerification
        ? db.orm.public.TcRecords.select("id", "isVerified")
            .where({ schoolId })
            .all()
        : Promise.resolve([]),
    ]);

  const publishedNotices = notices.filter((n) => n.isPublished).length;
  const draftNotices = notices.length - publishedNotices;
  const publishedGallery = gallery.filter((g) => g.isPublished).length;
  const draftGallery = gallery.length - publishedGallery;
  const publishedPrograms = programs.filter((p) => p.isPublished).length;
  const draftPrograms = programs.length - publishedPrograms;
  const publishedFaculty = faculty.filter((f) => f.isPublished).length;
  const draftFaculty = faculty.length - publishedFaculty;
  const publishedAchievements = achievements.filter((a) => a.isPublished).length;
  const draftAchievements = achievements.length - publishedAchievements;

  const programsLabel = MODULE_LABELS[schoolType]?.programs ?? "Programs";
  const facultyLabel = MODULE_LABELS[schoolType]?.faculty ?? "Faculty";

  const distribution: ModuleHealthRow[] = [
    {
      key: "notices",
      label: "Notices",
      href: "/admin/cms/notices",
      published: publishedNotices,
      draft: draftNotices,
      total: notices.length,
    },
    {
      key: "gallery",
      label: "Gallery",
      href: "/admin/cms/gallery",
      published: publishedGallery,
      draft: draftGallery,
      total: gallery.length,
    },
    ...(enabledModules.faculty
      ? [
          {
            key: "faculty",
            label: facultyLabel,
            href: "/admin/cms/faculty",
            published: publishedFaculty,
            draft: draftFaculty,
            total: faculty.length,
          },
        ]
      : []),
    ...(enabledModules.programs
      ? [
          {
            key: "programs",
            label: programsLabel,
            href: "/admin/cms/programs",
            published: publishedPrograms,
            draft: draftPrograms,
            total: programs.length,
          },
        ]
      : []),
    ...(enabledModules.achievements
      ? [
          {
            key: "achievements",
            label: "Achievements",
            href: "/admin/cms/achievements",
            published: publishedAchievements,
            draft: draftAchievements,
            total: achievements.length,
          },
        ]
      : []),
  ];

  // Real actionable content gaps
  const tasks: ContentTaskItem[] = [];

  if (draftNotices > 0) {
    tasks.push({
      id: "draft-notices",
      label: `${draftNotices} draft ${draftNotices === 1 ? "notice" : "notices"} awaiting review`,
      detail: "Unpublished circulars are hidden from the homepage",
      href: "/admin/cms/notices",
      severity: "warning",
    });
  }

  if (draftGallery > 0) {
    tasks.push({
      id: "draft-gallery",
      label: `${draftGallery} unpublished gallery ${draftGallery === 1 ? "photo" : "photos"}`,
      detail: "Review and publish uploaded campus photos",
      href: "/admin/cms/gallery",
      severity: "warning",
    });
  }

  if (enabledModules.faculty) {
    const incompleteFaculty = faculty.filter(
      (f) => !f.photoUrl?.trim() || !f.bio?.trim(),
    ).length;
    if (incompleteFaculty > 0) {
      tasks.push({
        id: "incomplete-faculty",
        label: `${incompleteFaculty} incomplete faculty ${incompleteFaculty === 1 ? "profile" : "profiles"}`,
        detail: "Missing portrait photo or short bio",
        href: "/admin/cms/faculty",
        severity: "info",
      });
    }
  }

  if (enabledModules.programs && draftPrograms > 0) {
    tasks.push({
      id: "draft-programs",
      label: `${draftPrograms} draft ${programsLabel.toLowerCase()}`,
      detail: "Not yet visible on the public academics page",
      href: "/admin/cms/programs",
      severity: "warning",
    });
  }

  if (isAboutIncomplete(ctx.institutionContent)) {
    tasks.push({
      id: "incomplete-about",
      label: "About Us section is incomplete",
      detail: "Add institution history and vision statement",
      href: "/admin/cms/about",
      severity: "warning",
    });
  }

  if (enabledModules.tcVerification) {
    const unverifiedTc = tcRecords.filter((t) => !t.isVerified).length;
    if (unverifiedTc > 0) {
      tasks.push({
        id: "unverified-tc",
        label: `${unverifiedTc} unverified TC ${unverifiedTc === 1 ? "record" : "records"}`,
        detail: "Pending verification for public lookup",
        href: "/admin/cms/tc",
        severity: "info",
      });
    }
  }

  // Content completeness score across core website sections
  const checks = [
    publishedNotices > 0,
    publishedGallery > 0,
    !isAboutIncomplete(ctx.institutionContent),
    ...(enabledModules.programs ? [publishedPrograms > 0] : []),
    ...(enabledModules.faculty ? [publishedFaculty > 0] : []),
  ];
  const completenessPct = Math.round(
    (checks.filter(Boolean).length / Math.max(1, checks.length)) * 100,
  );

  const recentPublished: ActivityFeedItem[] = [
    ...notices
      .filter((n) => n.isPublished)
      .slice(0, 4)
      .map((n) => ({
        id: `n-${n.id}`,
        domain: "cms" as const,
        title: n.title,
        subtitle: `Notice • ${n.category}`,
        timestamp: new Date(n.createdAt).toISOString(),
        href: "/admin/cms/notices",
      })),
    ...gallery
      .filter((g) => g.isPublished)
      .slice(0, 3)
      .map((g) => ({
        id: `g-${g.id}`,
        domain: "cms" as const,
        title: g.title,
        subtitle: `Gallery • ${g.category}`,
        timestamp: new Date(g.createdAt).toISOString(),
        href: "/admin/cms/gallery",
      })),
    ...programs
      .filter((p) => p.isPublished)
      .slice(0, 2)
      .map((p) => ({
        id: `p-${p.id}`,
        domain: "cms" as const,
        title: p.title,
        subtitle: programsLabel,
        timestamp: new Date(p.createdAt).toISOString(),
        href: "/admin/cms/programs",
      })),
  ]
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    )
    .slice(0, 6);

  return {
    schoolName: ctx.name,
    liveSiteUrl: ctx.liveSiteUrl,
    kpis: {
      publishedNotices,
      draftNotices,
      galleryItems: gallery.length,
      publishedGallery,
      facultyProfiles: faculty.length,
      publishedFaculty,
      publishedPrograms,
      totalDrafts:
        draftNotices +
        draftGallery +
        draftPrograms +
        draftFaculty +
        draftAchievements,
      completenessPct,
    },
    programsLabel,
    facultyEnabled: enabledModules.faculty,
    distribution,
    tasks,
    recentPublished,
    lastPublishedAt: recentPublished[0]?.timestamp ?? null,
  };
}

/**
 * 3. CRM Manager Aggregator — Admissions Operations ONLY (Zero CMS Queries)
 */
export async function getCrmManagerDashboardData(
  ctx: DashboardSchoolContext,
): Promise<CrmManagerDashboardData> {
  if (!ctx.enabledModules.admissionCrm) {
    return {
      schoolName: ctx.name,
      crmEnabled: false,
      kpis: {
        totalLeads: 0,
        newLeads: 0,
        newThisWeek: 0,
        unassignedLeads: 0,
        followUpsDue: 0,
        overdueFollowUps: 0,
        admittedLeads: 0,
        lostLeads: 0,
        conversionRatePct: 0,
      },
      pipeline: [],
      workload: { overdue: 0, dueToday: 0, upcoming: 0, unscheduled: 0 },
      priorityLeads: [],
    };
  }

  const schoolId = ctx.id;
  const now = new Date();
  const { startOfTodayIst, endOfTodayIst } = getIstDayBounds(now);
  const sevenDaysAgo = new Date(now.getTime() - 7 * DAY_MS);

  const [stages, enquiries] = await Promise.all([
    db.orm.public.CrmStages.select("id", "name", "position", "isFinal")
      .where({ schoolId })
      .orderBy((s) => s.position.asc())
      .all(),
    db.orm.public.AdmissionEnquiries.select(
      "id",
      "stageId",
      "assignedTo",
      "studentName",
      "parentName",
      "phone",
      "classApplyingFor",
      "source",
      "nextFollowUpAt",
      "createdAt",
    )
      .where({ schoolId })
      .orderBy((e) => e.createdAt.desc())
      .all(),
  ]);

  const { stageMap, firstStageId, lostIds, admittedIds, finalIds } =
    classifyStages(stages);

  const stageCounts = new Map<string, number>();
  let newLeads = 0;
  let newThisWeek = 0;
  let unassignedLeads = 0;
  let admittedLeads = 0;
  let lostLeads = 0;

  let overdue = 0;
  let dueToday = 0;
  let upcoming = 0;
  let unscheduled = 0;

  const activeDueLeads: PriorityLeadItem[] = [];

  for (const enq of enquiries) {
    if (enq.stageId) {
      stageCounts.set(enq.stageId, (stageCounts.get(enq.stageId) ?? 0) + 1);
    }

    if (new Date(enq.createdAt) >= sevenDaysAgo) newThisWeek++;

    const isNewStage = !enq.stageId || enq.stageId === firstStageId;
    if (isNewStage) newLeads++;

    const isClosed = Boolean(enq.stageId && finalIds.has(enq.stageId));
    if (!isClosed && !enq.assignedTo) unassignedLeads++;

    if (enq.stageId && admittedIds.has(enq.stageId)) admittedLeads++;
    if (enq.stageId && lostIds.has(enq.stageId)) lostLeads++;

    let isOverdue = false;
    let isDueToday = false;

    if (!isClosed) {
      if (!enq.nextFollowUpAt) {
        unscheduled++;
      } else {
        const followAt = new Date(enq.nextFollowUpAt);
        if (followAt < startOfTodayIst) {
          overdue++;
          isOverdue = true;
        } else if (followAt <= endOfTodayIst) {
          dueToday++;
          isDueToday = true;
        } else {
          upcoming++;
        }
      }
    }

    if (isOverdue || isDueToday) {
      activeDueLeads.push({
        id: enq.id,
        studentName: enq.studentName,
        parentName: enq.parentName,
        phone: enq.phone,
        classApplyingFor: enq.classApplyingFor,
        stageName:
          (enq.stageId ? stageMap.get(enq.stageId)?.name : null) ?? "New",
        source: enq.source,
        isUnassigned: !enq.assignedTo,
        isOverdue,
        isDueToday,
        nextFollowUpAt: enq.nextFollowUpAt
          ? new Date(enq.nextFollowUpAt).toISOString()
          : null,
        createdAt: new Date(enq.createdAt).toISOString(),
      });
    }
  }

  activeDueLeads.sort(
    (a, b) =>
      new Date(a.nextFollowUpAt!).getTime() -
      new Date(b.nextFollowUpAt!).getTime(),
  );

  const fallbackRecent: PriorityLeadItem[] = enquiries
    .slice(0, 6)
    .map((enq) => ({
      id: enq.id,
      studentName: enq.studentName,
      parentName: enq.parentName,
      phone: enq.phone,
      classApplyingFor: enq.classApplyingFor,
      stageName:
        (enq.stageId ? stageMap.get(enq.stageId)?.name : null) ?? "New",
      source: enq.source,
      isUnassigned: !enq.assignedTo,
      isOverdue: false,
      isDueToday: false,
      nextFollowUpAt: enq.nextFollowUpAt
        ? new Date(enq.nextFollowUpAt).toISOString()
        : null,
      createdAt: new Date(enq.createdAt).toISOString(),
    }));

  const totalLeads = enquiries.length;
  const pipeline: PipelineStageMetric[] = stages.map((stage) => {
    const count = stageCounts.get(stage.id) ?? 0;
    return {
      id: stage.id,
      name: stage.name,
      count,
      sharePct: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0,
      isFinal: stage.isFinal,
    };
  });

  const conversionRatePct =
    totalLeads > 0 ? Math.round((admittedLeads / totalLeads) * 100) : 0;

  return {
    schoolName: ctx.name,
    crmEnabled: true,
    kpis: {
      totalLeads,
      newLeads,
      newThisWeek,
      unassignedLeads,
      followUpsDue: overdue + dueToday,
      overdueFollowUps: overdue,
      admittedLeads,
      lostLeads,
      conversionRatePct,
    },
    pipeline,
    workload: { overdue, dueToday, upcoming, unscheduled },
    priorityLeads:
      activeDueLeads.length > 0 ? activeDueLeads.slice(0, 6) : fallbackRecent,
  };
}