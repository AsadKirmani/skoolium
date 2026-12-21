"use client";

import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import type { CrmManagerDashboardData } from "@/lib/admin/dashboard-types";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState, AdminPage, StatusBadge } from "@/components/admin/shared";
import { KpiCard } from "./kpi-card";

export function AdmissionsOfficerDashboard({
  data,
}: {
  data: CrmManagerDashboardData;
}) {
  if (!data.crmEnabled) {
    return (
      <AdminPage
        title="Admissions Desk"
        description={`${data.schoolName} — Admission enquiries and parent follow-up schedule.`}
      >
        <EmptyState
          icon={<Users />}
          title="Admissions Desk is disabled"
          description="Ask your school admin to enable the Admissions Desk module in School Settings."
        />
      </AdminPage>
    );
  }

  const { kpis, pipeline, workload, priorityLeads } = data;
  const maxStageCount = Math.max(1, ...pipeline.map((s) => s.count));
  const hasDueEnquiries = workload.overdue + workload.dueToday > 0;

  return (
    <AdminPage
      title="Admissions Desk"
      description={`${data.schoolName} — Daily parent follow-ups, admission stages, and confirmed admissions.`}
      actions={
        <Link
          href="/admin/admissions"
          className={buttonVariants({ variant: "default" })}
        >
          Open Enquiries
        </Link>
      }
    >
      {/* 5 Admissions KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-5">
        <KpiCard
          label="Total Enquiries"
          value={kpis.totalLeads}
          subtext={`+${kpis.newThisWeek} in last 7 days`}
          href="/admin/admissions"
        />
        <KpiCard
          label="New Enquiries"
          value={kpis.newLeads}
          subtext="Awaiting first call"
          href="/admin/admissions"
        />
        <KpiCard
          label="Parent Follow-ups"
          value={kpis.followUpsDue}
          subtext={
            kpis.overdueFollowUps > 0
              ? `${kpis.overdueFollowUps} overdue · ${workload.dueToday} today`
              : workload.dueToday > 0
                ? "Scheduled for today"
                : "No callbacks due today"
          }
          href="/admin/admissions"
          tone={
            kpis.overdueFollowUps > 0
              ? "error"
              : workload.dueToday > 0
                ? "warning"
                : "default"
          }
        />
        <KpiCard
          label="Unassigned"
          value={kpis.unassignedLeads}
          subtext="Enquiries without a counsellor"
          href="/admin/admissions"
          tone={kpis.unassignedLeads > 0 ? "warning" : "default"}
        />
        <KpiCard
          label="Admitted"
          value={kpis.admittedLeads}
          subtext={`${kpis.conversionRatePct}% admission rate`}
          href="/admin/admissions"
          tone={kpis.admittedLeads > 0 ? "success" : "default"}
        />
      </div>

      {/* Admission Stages + Callback Schedule */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="min-w-0 border-border bg-surface shadow-none lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border pb-4">
            <div className="min-w-0 space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Admission Stages
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Current enquiries across each step of your admission process
              </CardDescription>
            </div>
            <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-muted-foreground tabular-nums">
              {kpis.lostLeads} closed
            </span>
          </CardHeader>

          <CardContent className="space-y-3.5 pt-5">
            {pipeline.length === 0 ? (
              <div className="space-y-2 py-6 text-center">
                <p className="text-xs text-muted-foreground">
                  No admission stages configured yet.
                </p>
                <Link
                  href="/admin/admission-stages"
                  className="inline-block text-xs font-semibold text-primary hover:underline"
                >
                  Configure Stages
                </Link>
              </div>
            ) : (
              pipeline.map((stage) => {
                const widthPct =
                  stage.count === 0
                    ? 0
                    : Math.max(
                        4,
                        Math.round((stage.count / maxStageCount) * 100),
                      );

                return (
                  <div key={stage.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="min-w-0 truncate font-medium text-foreground">
                        {stage.name}
                      </span>
                      <span className="shrink-0 whitespace-nowrap text-muted-foreground tabular-nums">
                        {stage.count} ({stage.sharePct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-primary-to to-chart-1"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Callback Schedule + Quick Actions */}
        <div className="min-w-0 space-y-6">
          <Card className="min-w-0 border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Callback Schedule
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Active enquiries grouped by IST date
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 pt-4">
              <div className="min-w-0 rounded-lg border border-error-border bg-error-subtle/60 p-3">
                <p className="truncate text-[11px] font-medium text-error">
                  Overdue
                </p>
                <p className="mt-1 text-xl font-semibold text-error tabular-nums">
                  {workload.overdue}
                </p>
              </div>
              <div className="min-w-0 rounded-lg border border-warning-border bg-warning-subtle/60 p-3">
                <p className="truncate text-[11px] font-medium text-warning">
                  Due Today
                </p>
                <p className="mt-1 text-xl font-semibold text-warning tabular-nums">
                  {workload.dueToday}
                </p>
              </div>
              <div className="min-w-0 rounded-lg border border-border bg-surface-muted/50 p-3">
                <p className="truncate text-[11px] font-medium text-muted-foreground">
                  Upcoming
                </p>
                <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
                  {workload.upcoming}
                </p>
              </div>
              <div className="min-w-0 rounded-lg border border-border bg-surface-muted/50 p-3">
                <p className="truncate text-[11px] font-medium text-muted-foreground">
                  No Date Set
                </p>
                <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
                  {workload.unscheduled}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0 border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-4">
              <Link
                href="/admin/admissions"
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
              >
                <span className="min-w-0 truncate">Add Walk-in Enquiry</span>
                <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
              <Link
                href="/admin/admissions"
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
              >
                <span className="min-w-0 truncate">
                  Review Overdue Follow-ups
                </span>
                <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
              <Link
                href="/admin/admission-stages"
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
              >
                <span className="min-w-0 truncate">
                  Manage Admission Stages
                </span>
                <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Priority / Recent Enquiries */}
      <Card className="min-w-0 overflow-hidden border-border bg-surface shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border pb-4">
          <div className="min-w-0 space-y-0.5">
            <CardTitle className="text-sm font-semibold text-foreground">
              {hasDueEnquiries ? "Due & Overdue Follow-ups" : "Recent Enquiries"}
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              {hasDueEnquiries
                ? "Parents scheduled for a callback today or earlier"
                : "Latest admission enquiries from website, WhatsApp, and walk-ins"}
            </CardDescription>
          </div>
          <Link
            href="/admin/admissions"
            className="shrink-0 whitespace-nowrap text-xs font-semibold text-primary hover:underline"
          >
            View All
          </Link>
        </CardHeader>

        <CardContent className="p-0">
          {priorityLeads.length === 0 ? (
            <p className="px-5 py-10 text-center text-xs text-muted-foreground">
              No enquiries recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {priorityLeads.map((enquiry) => {
                const dialPhone = enquiry.phone.replace(/[^0-9+]/g, "");
                const cleanPhone = enquiry.phone.replace(/\D/g, "").slice(-10);

                return (
                  <div
                    key={enquiry.id}
                    className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-surface-muted/40 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <p className="break-words text-sm font-semibold text-foreground">
                          {enquiry.studentName}
                        </p>
                        <Badge
                          variant="secondary"
                          className="max-w-full truncate rounded-full text-[10px] font-medium"
                        >
                          {enquiry.classApplyingFor}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="max-w-full truncate rounded-full text-[10px] font-medium"
                        >
                          {enquiry.stageName}
                        </Badge>
                        {enquiry.isOverdue && (
                          <StatusBadge variant="error" label="Overdue" />
                        )}
                        {enquiry.isDueToday && !enquiry.isOverdue && (
                          <StatusBadge variant="pending" label="Due Today" />
                        )}
                        {enquiry.isUnassigned && (
                          <StatusBadge variant="draft" label="Unassigned" />
                        )}
                      </div>
                      <p className="break-words text-xs text-muted-foreground">
                        {enquiry.parentName} • {enquiry.phone} •{" "}
                        <span className="capitalize">
                          {enquiry.source.replace(/_/g, " ")}
                        </span>
                      </p>
                    </div>

                    <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
                      {dialPhone && (
                        <a
                          href={`tel:${dialPhone}`}
                          className={`${buttonVariants({
                            variant: "outline",
                            size: "sm",
                          })} flex-1 sm:flex-initial`}
                        >
                          Call
                        </a>
                      )}
                      {cleanPhone.length === 10 && (
                        <a
                          href={`https://wa.me/91${cleanPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-7 flex-1 items-center justify-center rounded-md border border-success-border bg-success-subtle px-2.5 text-xs font-semibold text-success transition hover:brightness-95 sm:flex-initial"
                        >
                          WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </AdminPage>
  );
}

// Temporary alias until app/admin/page.tsx import is updated
export { AdmissionsOfficerDashboard as CrmManagerDashboard };