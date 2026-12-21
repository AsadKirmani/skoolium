"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { SchoolAdminDashboardData } from "@/lib/admin/dashboard-types";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatusBadge, AdminPage } from "@/components/admin/shared";
import { KpiCard } from "./kpi-card";

function formatShortIst(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatActivityDomain(domain: string) {
  const upper = domain.trim().toUpperCase();
  if (upper === "CRM") return "Admissions";
  if (upper === "CMS") return "Website";
  return domain;
}

export function SchoolAdminDashboard({
  data,
}: {
  data: SchoolAdminDashboardData;
}) {
  const { kpis, monthlyTrend, moduleHealth, recentActivity, crmEnabled } = data;
  const maxTrend = Math.max(1, ...monthlyTrend.map((m) => m.count));

  return (
    <AdminPage
      title="Daily Overview"
      description={`${data.schoolName} — Admissions activity, website publishing status, and recent updates.`}
      actions={
        data.liveSiteUrl ? (
          <a
            href={data.liveSiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "default" })}
          >
            Visit Live Site
          </a>
        ) : undefined
      }
    >
      {/* 4 Consolidated KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {crmEnabled ? (
          <>
            <KpiCard
              label="Total Enquiries"
              value={kpis.totalEnquiries}
              subtext={`+${kpis.newThisWeek} in last 7 days · ${kpis.conversionRatePct}% admitted`}
              href="/admin/admissions"
            />
            <KpiCard
              label="Parent Follow-ups"
              value={kpis.pendingFollowUps}
              subtext={
                kpis.overdueFollowUps > 0
                  ? `${kpis.overdueFollowUps} overdue · action required`
                  : kpis.pendingFollowUps > 0
                    ? "Scheduled for today"
                    : "All caught up for today"
              }
              href="/admin/admissions"
              tone={
                kpis.overdueFollowUps > 0
                  ? "error"
                  : kpis.pendingFollowUps > 0
                    ? "warning"
                    : "default"
              }
            />
          </>
        ) : (
          <KpiCard
            label="Published Notices"
            value={kpis.publishedNotices}
            subtext="Live on public notice board"
            href="/admin/notices"
          />
        )}

        <KpiCard
          label="Live Website Items"
          value={kpis.publishedContent}
          subtext={`${kpis.publishedNotices} live notices on notice board`}
          href="/admin/notices"
        />

        <KpiCard
          label="Unpublished Drafts"
          value={kpis.draftContent}
          subtext={
            kpis.draftContent > 0
              ? "Draft items awaiting review"
              : "All website sections are published"
          }
          href="/admin/notices"
          tone={kpis.draftContent > 0 ? "warning" : "default"}
        />
      </div>

      {/* Main Row: Admission Trend + Right Column (Website Sections + Quick Actions) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {/* Monthly Admission Trend */}
          {crmEnabled && (
            <Card className="min-w-0 border-border bg-surface shadow-none">
              <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border pb-4">
                <div className="min-w-0 space-y-0.5">
                  <CardTitle className="text-sm font-semibold text-foreground">
                    Admission Trend (Last 6 Months)
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Monthly enquiries received across website, WhatsApp, and
                    walk-ins
                  </CardDescription>
                </div>
                <div className="shrink-0 whitespace-nowrap text-right">
                  <p className="text-xs font-semibold text-primary tabular-nums">
                    {kpis.admittedCount} Admitted
                  </p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {kpis.conversionRatePct}% admission rate
                  </p>
                </div>
              </CardHeader>

              <CardContent className="pt-5">
                <div className="grid h-44 grid-cols-6 items-end gap-2 sm:gap-3">
                  {monthlyTrend.map((point) => {
                    const heightPct =
                      point.count === 0
                        ? 4
                        : Math.max(
                            12,
                            Math.round((point.count / maxTrend) * 100),
                          );

                    return (
                      <div
                        key={point.key}
                        className="flex h-full min-w-0 flex-col items-center justify-end gap-2"
                      >
                        <span className="text-[11px] font-semibold text-foreground tabular-nums">
                          {point.count}
                        </span>
                        <div className="flex h-28 w-full items-end rounded-md bg-surface-muted/70 p-1">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className="w-full rounded-sm bg-gradient-to-t from-primary-to to-chart-1 transition-all"
                          />
                        </div>
                        <span className="truncate text-[11px] font-medium text-muted-foreground">
                          {point.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Activity Feed */}
          <Card className="min-w-0 overflow-hidden border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Recent Activity
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Latest parent follow-ups and website publishing updates
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {recentActivity.length === 0 ? (
                <p className="px-5 py-10 text-center text-xs text-muted-foreground">
                  No recent activity recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {recentActivity.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="flex items-start justify-between gap-3 px-4 py-3 transition hover:bg-surface-muted/40 sm:px-5"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="secondary"
                            className="shrink-0 rounded-full text-[10px] font-semibold"
                          >
                            {formatActivityDomain(item.domain)}
                          </Badge>
                          <p className="truncate text-xs font-semibold text-foreground">
                            {item.title}
                          </p>
                        </div>
                        <p className="line-clamp-1 text-xs text-muted-foreground">
                          {item.subtitle}
                        </p>
                      </div>
                      <span className="shrink-0 whitespace-nowrap text-[11px] text-muted-foreground tabular-nums">
                        {formatShortIst(item.timestamp)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Website Sections + Quick Actions */}
        <div className="min-w-0 space-y-6">
          <Card className="min-w-0 overflow-hidden border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Website Sections
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Published vs draft count per active section
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {moduleHealth.map((mod) => (
                <Link
                  key={mod.key}
                  href={mod.href}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-surface-muted/40 sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {mod.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {mod.published} published
                      {mod.draft > 0 ? ` · ${mod.draft} draft` : ""}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge
                      variant={
                        mod.draft > 0
                          ? "pending"
                          : mod.published > 0
                            ? "published"
                            : "draft"
                      }
                      label={
                        mod.draft > 0
                          ? `${mod.draft} draft`
                          : mod.published > 0
                            ? "Live"
                            : "Empty"
                      }
                    />
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card className="min-w-0 border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-4">
              {crmEnabled && (
                <Link
                  href="/admin/admissions"
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
                >
                  <span className="min-w-0 truncate">
                    Review Parent Follow-ups
                  </span>
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                </Link>
              )}
              <Link
                href="/admin/notices"
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
              >
                <span className="min-w-0 truncate">Publish New Notice</span>
                <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
              <Link
                href="/admin/gallery"
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
              >
                <span className="min-w-0 truncate">Upload Gallery Photos</span>
                <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
              <Link
                href="/admin/settings"
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
              >
                <span className="min-w-0 truncate">
                  School Settings &amp; Theme
                </span>
                <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminPage>
  );
}
