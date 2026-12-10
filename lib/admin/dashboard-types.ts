export interface MonthlyTrendPoint {
  key: string;
  label: string;
  count: number;
}

export interface ModuleHealthRow {
  key: string;
  label: string;
  href: string;
  published: number;
  draft: number;
  total: number;
}

export interface ActivityFeedItem {
  id: string;
  domain: "crm" | "cms";
  title: string;
  subtitle: string;
  timestamp: string;
  href: string;
}

export interface ContentTaskItem {
  id: string;
  label: string;
  detail: string;
  href: string;
  severity: "warning" | "info";
}

export interface PipelineStageMetric {
  id: string;
  name: string;
  count: number;
  sharePct: number;
  isFinal: boolean;
}

export interface PriorityLeadItem {
  id: string;
  studentName: string;
  parentName: string;
  phone: string;
  classApplyingFor: string;
  stageName: string;
  source: string;
  isUnassigned: boolean;
  isOverdue: boolean;
  isDueToday: boolean;
  nextFollowUpAt: string | null;
  createdAt: string;
}

export interface SchoolAdminDashboardData {
  schoolName: string;
  liveSiteUrl: string | null;
  crmEnabled: boolean;
  kpis: {
    totalEnquiries: number;
    newThisWeek: number;
    pendingFollowUps: number;
    overdueFollowUps: number;
    admittedCount: number;
    conversionRatePct: number;
    publishedContent: number;
    draftContent: number;
    publishedNotices: number;
  };
  monthlyTrend: MonthlyTrendPoint[];
  moduleHealth: ModuleHealthRow[];
  recentActivity: ActivityFeedItem[];
}

export interface CmsManagerDashboardData {
  schoolName: string;
  liveSiteUrl: string | null;
  kpis: {
    publishedNotices: number;
    draftNotices: number;
    galleryItems: number;
    publishedGallery: number;
    facultyProfiles: number;
    publishedFaculty: number;
    publishedPrograms: number;
    totalDrafts: number;
    completenessPct: number;
  };
  programsLabel: string;
  facultyEnabled: boolean;
  distribution: ModuleHealthRow[];
  tasks: ContentTaskItem[];
  recentPublished: ActivityFeedItem[];
  lastPublishedAt: string | null;
}

export interface CrmManagerDashboardData {
  schoolName: string;
  crmEnabled: boolean;
  kpis: {
    totalLeads: number;
    newLeads: number;
    newThisWeek: number;
    unassignedLeads: number;
    followUpsDue: number;
    overdueFollowUps: number;
    admittedLeads: number;
    lostLeads: number;
    conversionRatePct: number;
  };
  pipeline: PipelineStageMetric[];
  workload: {
    overdue: number;
    dueToday: number;
    upcoming: number;
    unscheduled: number;
  };
  priorityLeads: PriorityLeadItem[];
}