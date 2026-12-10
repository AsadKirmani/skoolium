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
import { EmptyState, PageHeader, StatusBadge } from "@/components/admin/shared";
import { KpiCard } from "./kpi-card";

export function CrmManagerDashboard({
  data,
}: {
  data: CrmManagerDashboardData;
}) {
  if (!data.crmEnabled) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Admission Operations"
          description={`${data.schoolName} — Admissions pipeline and follow-up queue.`}
        />
        <EmptyState
          icon={<Users />}
          title="Admission CRM is disabled"
          description="Ask your school administrator to enable the Admission CRM module in School Settings."
        />
      </div>
    );
  }

  const { kpis, pipeline, workload, priorityLeads } = data;
  const maxStageCount = Math.max(1, ...pipeline.map((s) => s.count));
  const hasDueLeads = workload.overdue + workload.dueToday > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admission Operations"
        description={`${data.schoolName} — Daily follow-up queue, pipeline stages, and admission conversions.`}
        actions={
          <Link
            href="/admin/crm"
            className={buttonVariants({ variant: "default" })}
          >
            Open CRM Pipeline
          </Link>
        }
      />

      {/* 5 Operational CRM KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          label="Total Leads"
          value={kpis.totalLeads}
          subtext={`+${kpis.newThisWeek} in last 7 days`}
          href="/admin/crm"
        />
        <KpiCard
          label="New Leads"
          value={kpis.newLeads}
          subtext="Awaiting initial outreach"
          href="/admin/crm"
        />
        <KpiCard
          label="Follow-ups Due"
          value={kpis.followUpsDue}
          subtext={
            kpis.overdueFollowUps > 0
              ? `${kpis.overdueFollowUps} overdue · ${workload.dueToday} today`
              : workload.dueToday > 0
                ? "Scheduled for today"
                : "No callbacks due today"
          }
          href="/admin/crm"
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
          subtext="Active leads without owner"
          href="/admin/crm"
          tone={kpis.unassignedLeads > 0 ? "warning" : "default"}
        />
        <KpiCard
          label="Admitted"
          value={kpis.admittedLeads}
          subtext={`${kpis.conversionRatePct}% conversion rate`}
          href="/admin/crm"
          tone={kpis.admittedLeads > 0 ? "success" : "default"}
        />
      </div>

      {/* Pipeline + Follow-up Workload */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="border-border bg-surface shadow-none lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Lead Pipeline
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Current lead distribution across your CRM stages
              </CardDescription>
            </div>
            <span className="text-xs font-semibold text-muted-foreground tabular-nums">
              {kpis.lostLeads} lost
            </span>
          </CardHeader>

          <CardContent className="space-y-3.5 pt-5">
            {pipeline.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No CRM stages configured yet.
              </p>
            ) : (
              pipeline.map((stage) => {
                const widthPct =
                  stage.count === 0
                    ? 0
                    : Math.max(4, Math.round((stage.count / maxStageCount) * 100));

                return (
                  <div key={stage.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">
                        {stage.name}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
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

        {/* Workload + Quick Actions */}
        <div className="space-y-6">
          <Card className="border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Follow-up Workload
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Active leads grouped by IST schedule
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 pt-4">
              <div className="rounded-lg border border-error-border bg-error-subtle/60 p-3">
                <p className="text-[11px] font-medium text-error">Overdue</p>
                <p className="mt-1 text-xl font-semibold text-error tabular-nums">
                  {workload.overdue}
                </p>
              </div>
              <div className="rounded-lg border border-warning-border bg-warning-subtle/60 p-3">
                <p className="text-[11px] font-medium text-warning">Due Today</p>
                <p className="mt-1 text-xl font-semibold text-warning tabular-nums">
                  {workload.dueToday}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-surface-muted/50 p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Upcoming
                </p>
                <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
                  {workload.upcoming}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-surface-muted/50 p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  No Date Set
                </p>
                <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">
                  {workload.unscheduled}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-4">
              <Link
                href="/admin/crm"
                className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
              >
                <span>Add Walk-in Enquiry</span>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </Link>
              <Link
                href="/admin/crm"
                className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
              >
                <span>Review Overdue Follow-ups</span>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </Link>
              <Link
                href="/admin/crm"
                className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
              >
                <span>Assign Unassigned Leads</span>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Priority / Recent Leads */}
      <Card className="border-border bg-surface shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold text-foreground">
              {hasDueLeads ? "Due & Overdue Follow-ups" : "Recent Enquiries"}
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              {hasDueLeads
                ? "Parents scheduled for a callback today or earlier"
                : "Latest admission enquiries across all channels"}
            </CardDescription>
          </div>
          <Link
            href="/admin/crm"
            className="text-xs font-semibold text-primary hover:underline"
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
              {priorityLeads.map((lead) => {
                const dialPhone = lead.phone.replace(/[^0-9+]/g, "");
                const cleanPhone = lead.phone.replace(/\D/g, "").slice(-10);

                return (
                  <div
                    key={lead.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-surface-muted/40"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">
                          {lead.studentName}
                        </p>
                        <Badge
                          variant="secondary"
                          className="rounded-full text-[10px] font-medium"
                        >
                          {lead.classApplyingFor}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="rounded-full text-[10px] font-medium"
                        >
                          {lead.stageName}
                        </Badge>
                        {lead.isOverdue && (
                          <StatusBadge variant="error" label="Overdue" />
                        )}
                        {lead.isDueToday && !lead.isOverdue && (
                          <StatusBadge variant="pending" label="Due Today" />
                        )}
                        {lead.isUnassigned && (
                          <StatusBadge variant="draft" label="Unassigned" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {lead.parentName} • {lead.phone} •{" "}
                        <span className="capitalize">
                          {lead.source.replace(/_/g, " ")}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {dialPhone && (
                        <a
                          href={`tel:${dialPhone}`}
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                          })}
                        >
                          Call
                        </a>
                      )}
                      {cleanPhone.length === 10 && (
                        <a
                          href={`https://wa.me/91${cleanPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-7 items-center justify-center rounded-md border border-success-border bg-success-subtle px-2.5 text-xs font-semibold text-success transition hover:brightness-95"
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
    </div>
  );
}