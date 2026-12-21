"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CmsManagerDashboardData } from "@/lib/admin/dashboard-types";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AdminPage, StatusBadge } from "@/components/admin/shared";
import { KpiCard } from "./kpi-card";

function formatShortIst(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
  }).format(new Date(iso));
}

export function WebsiteCoordinatorDashboard({
  data,
}: {
  data: CmsManagerDashboardData;
}) {
  const { kpis, distribution, tasks, recentPublished, lastPublishedAt } = data;
  const maxTotal = Math.max(1, ...distribution.map((d) => d.total));

  return (
    <AdminPage
      title="School Website"
      description={`${data.schoolName} — Notice board, gallery, and website completeness (${kpis.completenessPct}%).`}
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
      {/* 4 Website KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <KpiCard
          label="Published Notices"
          value={kpis.publishedNotices}
          subtext={
            lastPublishedAt
              ? `Last updated ${formatShortIst(lastPublishedAt)}`
              : "No notices published yet"
          }
          href="/admin/notices"
        />

        <KpiCard
          label="Unpublished Drafts"
          value={kpis.totalDrafts}
          subtext={
            kpis.draftNotices > 0
              ? `${kpis.draftNotices} draft notices awaiting publish`
              : kpis.totalDrafts > 0
                ? "Draft items across website sections"
                : "Zero pending drafts"
          }
          href="/admin/notices"
          tone={kpis.totalDrafts > 0 ? "warning" : "default"}
        />

        <KpiCard
          label="Photo Gallery"
          value={kpis.galleryItems}
          subtext={`${kpis.publishedGallery} live on public gallery`}
          href="/admin/gallery"
        />

        {data.facultyEnabled ? (
          <KpiCard
            label="Teachers & Faculty"
            value={kpis.facultyProfiles}
            subtext={`${kpis.publishedFaculty} published in directory`}
            href="/admin/faculty"
          />
        ) : (
          <KpiCard
            label={data.programsLabel}
            value={kpis.publishedPrograms}
            subtext="Published on public website"
            href="/admin/programs"
          />
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {/* Website Sections */}
          <Card className="min-w-0 border-border bg-surface shadow-none">
            <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border pb-4">
              <div className="min-w-0 space-y-0.5">
                <CardTitle className="text-sm font-semibold text-foreground">
                  Website Sections
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Published and draft entries across active website sections
                </CardDescription>
              </div>
              <div className="shrink-0">
                <StatusBadge
                  variant={kpis.completenessPct >= 80 ? "published" : "pending"}
                  label={`${kpis.completenessPct}% Complete`}
                />
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-5">
              {distribution.map((row) => {
                const publishedWidth = Math.round(
                  (row.published / maxTotal) * 100,
                );
                const draftWidth = Math.round((row.draft / maxTotal) * 100);

                return (
                  <Link
                    key={row.key}
                    href={row.href}
                    className="group block space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="min-w-0 truncate font-medium text-foreground group-hover:text-primary">
                        {row.label}
                      </span>
                      <span className="shrink-0 whitespace-nowrap text-muted-foreground tabular-nums">
                        {row.published} published
                        {row.draft > 0 ? ` · ${row.draft} draft` : ""}
                      </span>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                      {row.published > 0 && (
                        <div
                          style={{ width: `${Math.max(4, publishedWidth)}%` }}
                          className="h-full bg-primary"
                        />
                      )}
                      {row.draft > 0 && (
                        <div
                          style={{ width: `${Math.max(4, draftWidth)}%` }}
                          className="h-full bg-warning/70"
                        />
                      )}
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>

          {/* Recently Published */}
          <Card className="min-w-0 overflow-hidden border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Recently Published
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Latest live updates across notice board, gallery, and academics
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {recentPublished.length === 0 ? (
                <p className="px-5 py-10 text-center text-xs text-muted-foreground">
                  No published updates yet. Start by posting a notice or
                  uploading gallery photos.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {recentPublished.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-surface-muted/40 sm:px-5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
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

        {/* Right Column: Pending Updates & Quick Actions */}
        <div className="min-w-0 space-y-6">
          <Card className="min-w-0 overflow-hidden border-border bg-surface shadow-none">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Pending Updates ({tasks.length})
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Drafts and incomplete website sections that need attention
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {tasks.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <StatusBadge variant="published" label="All Caught Up" />
                  <p className="mt-2 text-xs text-muted-foreground">
                    No pending drafts or missing core website sections.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {tasks.map((task) => (
                    <Link
                      key={task.id}
                      href={task.href}
                      className="flex items-start justify-between gap-3 px-4 py-3.5 transition hover:bg-surface-muted/40 sm:px-5"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="break-words text-xs font-semibold text-foreground">
                          {task.label}
                        </p>
                        <p className="break-words text-[11px] text-muted-foreground">
                          {task.detail}
                        </p>
                      </div>
                      <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  ))}
                </div>
              )}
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
                href="/admin/notices"
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
              >
                <span className="min-w-0 truncate">Post New Notice</span>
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
                href="/admin/about"
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs font-medium text-foreground transition hover:border-border-strong hover:bg-accent"
              >
                <span className="min-w-0 truncate">Update About School</span>
                <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminPage>
  );
}

// Temporary alias until app/admin/page.tsx import is updated
export { WebsiteCoordinatorDashboard as CmsManagerDashboard };
