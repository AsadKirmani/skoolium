"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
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
  CollegeSectionSheet,
  type CollegeContent,
  type CollegeSection,
} from "./college-section-sheet";
import {
  DetailItem,
  DocLinkItem,
  EmptySectionHint,
} from "./section-primitives";
import { useInstitutionContentSave } from "./use-institution-content";

export function CollegeContentForm({
  initialContent,
}: {
  initialContent: InstitutionContent;
}) {
  const [data, setData] = useState<CollegeContent>({
    affiliationDetails: initialContent.college?.affiliationDetails ?? "",
    naacGrade: initialContent.college?.naacGrade ?? "",
    nirfRank: initialContent.college?.nirfRank ?? "",
    prospectusUrl: initialContent.college?.prospectusUrl ?? "",
    academicCalendarUrl: initialContent.college?.academicCalendarUrl ?? "",
    placementOverview: initialContent.college?.placementOverview ?? "",
    scholarshipInfo: initialContent.college?.scholarshipInfo ?? "",
    placementStats: initialContent.college?.placementStats ?? [],
    topRecruiters: initialContent.college?.topRecruiters ?? [],
    facilities: initialContent.college?.facilities ?? [],
    researchHighlights: initialContent.college?.researchHighlights ?? [],
    clubsAndSocieties: initialContent.college?.clubsAndSocieties ?? [],
    committees: initialContent.college?.committees ?? [],
    accreditationDocs: initialContent.college?.accreditationDocs ?? [],
  });

  const [editingSection, setEditingSection] = useState<CollegeSection | null>(
    null,
  );
  const { saving, saveSection } = useInstitutionContentSave(
    "college",
    "College info updated",
  );

  async function handleSave(nextData: CollegeContent): Promise<boolean> {
    const ok = await saveSection(nextData);
    if (ok) setData(nextData);
    return ok;
  }

  const stats = data.placementStats ?? [];
  const recruiters = data.topRecruiters ?? [];
  const committees = data.committees ?? [];
  const docs = data.accreditationDocs ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Placements, NAAC & Statutory Info"
        description="Manage university affiliation, placements, recruiters, scholarships, committees, and NAAC/NIRF disclosures."
      />

      <div className="max-w-4xl space-y-5">
        {/* Affiliation, Accreditation & Prospectus */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Affiliation, Accreditation &amp; Prospectus
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                University recognition, NAAC/NIRF badges, brochures, and
                scholarships
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("affiliation")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <DetailItem
              label="University Affiliation / UGC"
              value={data.affiliationDetails}
            />
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <DetailItem label="NAAC Grade" value={data.naacGrade} />
              <DetailItem label="NIRF Ranking" value={data.nirfRank} />
              <DocLinkItem label="Prospectus" url={data.prospectusUrl} />
              <DocLinkItem
                label="Academic Calendar"
                url={data.academicCalendarUrl}
              />
            </dl>
            <div className="border-t border-border pt-4">
              <DetailItem
                label="Scholarship & Financial Aid"
                value={data.scholarshipInfo}
                multiline
              />
            </div>
          </CardContent>
        </Card>

        {/* Placements & Recruiters */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Placements, Internships &amp; Recruiters
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Placement metrics and hiring partners showcased on your website
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("placements")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            {stats.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {stats.map((stat, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-border bg-surface-muted/50 px-3.5 py-3"
                  >
                    <p className="text-[11px] font-medium text-muted-foreground">
                      {stat.label || "Metric"}
                    </p>
                    <p className="mt-1 text-lg font-semibold tracking-tight text-primary tabular-nums">
                      {stat.value || "—"}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <DetailItem
              label="Placement Cell Overview"
              value={data.placementOverview}
              multiline
            />

            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Top Recruiters
              </p>
              {recruiters.length === 0 ? (
                <p className="text-sm text-muted-foreground/60">Not added yet</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {recruiters.map((name, idx) => (
                    <Badge
                      key={idx}
                      variant="secondary"
                      className="rounded-full text-xs font-medium"
                    >
                      {name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Statutory Committees */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Anti-Ragging, Grievance &amp; Statutory Committees (
                {committees.length})
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Mandatory UGC/AICTE student welfare cells and helplines
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("committees")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="pt-5">
            {committees.length === 0 ? (
              <EmptySectionHint text="No statutory committees listed yet." />
            ) : (
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                {committees.map((c, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-1 bg-surface-muted/30 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">
                        {c.name || "Untitled Committee"}
                      </p>
                      {c.description && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {c.description}
                        </p>
                      )}
                    </div>
                    {c.contactOrUrl && (
                      <span className="shrink-0 text-xs font-medium text-primary">
                        {c.contactOrUrl}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* NAAC / NIRF Disclosures */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                NAAC / NIRF &amp; Accreditation Disclosures ({docs.length})
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Public links to SSR reports, IQAC minutes, and NIRF submissions
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("accreditation")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="pt-5">
            {docs.length === 0 ? (
              <EmptySectionHint text="No accreditation documents added yet." />
            ) : (
              <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                {docs.map((doc, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 bg-surface-muted/30 px-3.5 py-2.5"
                  >
                    <p className="truncate text-xs font-semibold text-foreground">
                      {doc.title || "Untitled Document"}
                    </p>
                    {doc.fileUrl && (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        <span>View PDF</span>
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <CollegeSectionSheet
        section={editingSection}
        onOpenChange={(open) => {
          if (!open) setEditingSection(null);
        }}
        data={data}
        saving={saving}
        onSave={handleSave}
      />
    </div>
  );
}