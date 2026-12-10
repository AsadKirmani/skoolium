"use client";

import { useState } from "react";
import type { InstitutionContent } from "@/types/school";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/admin/shared";
import {
  K12SectionSheet,
  type K12Content,
  type K12Section,
} from "./k12-section-sheet";
import {
  DetailItem,
  DocLinkItem,
  EmptySectionHint,
} from "./section-primitives";
import { useInstitutionContentSave } from "./use-institution-content";

export function K12ContentForm({
  initialContent,
}: {
  initialContent: InstitutionContent;
}) {
  const [k12, setK12] = useState<K12Content>({
    boardName: initialContent.k12?.boardName ?? "",
    affiliationNumber: initialContent.k12?.affiliationNumber ?? "",
    curriculumOverview: initialContent.k12?.curriculumOverview ?? "",
    academicCalendarUrl: initialContent.k12?.academicCalendarUrl ?? "",
    examScheduleUrl: initialContent.k12?.examScheduleUrl ?? "",
    handbookUrl: initialContent.k12?.handbookUrl ?? "",
    reportCardNote: initialContent.k12?.reportCardNote ?? "",
    transportRoutes: initialContent.k12?.transportRoutes ?? [],
    facilities: initialContent.k12?.facilities ?? [],
    clubsAndHouses: initialContent.k12?.clubsAndHouses ?? [],
  });

  const [editingSection, setEditingSection] = useState<K12Section | null>(null);
  const { saving, saveSection } = useInstitutionContentSave(
    "k12",
    "Campus & academic info updated",
  );

  async function handleSave(nextData: K12Content): Promise<boolean> {
    const ok = await saveSection(nextData);
    if (ok) setK12(nextData);
    return ok;
  }

  const routes = k12.transportRoutes ?? [];
  const facilities = k12.facilities ?? [];
  const clubs = k12.clubsAndHouses ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus, Academics & Transport"
        description="Manage board affiliation, academic calendars, transport routes, facilities, and clubs."
      />

      <div className="max-w-4xl space-y-5">
        {/* Board Affiliation & Policies */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Board Affiliation, Academics &amp; Policies
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Board credentials, calendars, exam schedules, and curriculum
                notes
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("academics")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              <DetailItem label="Board" value={k12.boardName} />
              <DetailItem
                label="Affiliation No."
                value={k12.affiliationNumber}
              />
              <DocLinkItem
                label="Academic Calendar"
                url={k12.academicCalendarUrl}
              />
              <DocLinkItem label="Exam Schedule" url={k12.examScheduleUrl} />
              <DocLinkItem label="Handbook" url={k12.handbookUrl} />
            </dl>

            <dl className="grid gap-5 border-t border-border pt-4 sm:grid-cols-2">
              <DetailItem
                label="Curriculum Overview"
                value={k12.curriculumOverview}
                multiline
              />
              <DetailItem
                label="Assessment & Report Cards"
                value={k12.reportCardNote}
                multiline
              />
            </dl>
          </CardContent>
        </Card>

        {/* Transport Routes */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Transport Routes ({routes.length})
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Active bus routes, major stops, and morning timings
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("transport")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="pt-5">
            {routes.length === 0 ? (
              <EmptySectionHint text="No transport routes listed yet." />
            ) : (
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                {routes.map((route, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-1 bg-surface-muted/30 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">
                        {route.routeName || `Route ${idx + 1}`}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {route.stops || "Stops not specified"}
                      </p>
                    </div>
                    {route.timing && (
                      <Badge
                        variant="secondary"
                        className="w-fit shrink-0 rounded-full text-[11px] font-medium tabular-nums"
                      >
                        {route.timing}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Facilities */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Library, Labs, Sports &amp; Facilities ({facilities.length})
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Key campus infrastructure showcased to parents
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("facilities")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="pt-5">
            {facilities.length === 0 ? (
              <EmptySectionHint text="No campus facilities listed yet." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {facilities.map((fac, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-border bg-surface-muted/40 p-3"
                  >
                    <p className="text-xs font-semibold text-foreground">
                      {fac.name || "Untitled Facility"}
                    </p>
                    {fac.description && (
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {fac.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Clubs & Houses */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Clubs, Houses &amp; Extracurriculars ({clubs.length})
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Student houses, hobby clubs, and co-curricular societies
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("clubs")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="pt-5">
            {clubs.length === 0 ? (
              <EmptySectionHint text="No clubs or houses listed yet." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {clubs.map((item, idx) => (
                  <div
                    key={idx}
                    className="space-y-1.5 rounded-lg border border-border bg-surface-muted/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {item.name || "Untitled"}
                      </p>
                      <Badge
                        variant="secondary"
                        className="rounded-full text-[10px] capitalize"
                      >
                        {item.type}
                      </Badge>
                    </div>
                    {item.description && (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <K12SectionSheet
        section={editingSection}
        onOpenChange={(open) => {
          if (!open) setEditingSection(null);
        }}
        data={k12}
        saving={saving}
        onSave={handleSave}
      />
    </div>
  );
}