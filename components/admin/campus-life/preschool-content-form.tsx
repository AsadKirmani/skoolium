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
  PreschoolSectionSheet,
  type PreschoolContent,
  type PreschoolSection,
} from "./preschool-section-sheet";
import {
  DetailItem,
  DocLinkItem,
  EmptySectionHint,
} from "./section-primitives";
import { useInstitutionContentSave } from "./use-institution-content";

export function PreschoolContentForm({
  initialContent,
}: {
  initialContent: InstitutionContent;
}) {
  const [data, setData] = useState<PreschoolContent>({
    curriculumApproach: initialContent.preschool?.curriculumApproach ?? "",
    teacherChildRatio: initialContent.preschool?.teacherChildRatio ?? "",
    daycareTimings: initialContent.preschool?.daycareTimings ?? "",
    daycareDetails: initialContent.preschool?.daycareDetails ?? "",
    safetyAndCctvPolicy: initialContent.preschool?.safetyAndCctvPolicy ?? "",
    transportInfo: initialContent.preschool?.transportInfo ?? "",
    holidayCalendarUrl: initialContent.preschool?.holidayCalendarUrl ?? "",
    ageCriteria: initialContent.preschool?.ageCriteria ?? [
      { programName: "Playgroup", minMonths: 18, maxMonths: 30 },
      { programName: "Nursery", minMonths: 30, maxMonths: 42 },
      { programName: "LKG", minMonths: 42, maxMonths: 54 },
      { programName: "UKG", minMonths: 54, maxMonths: 66 },
    ],
    parentTestimonials: initialContent.preschool?.parentTestimonials ?? [],
  });

  const [editingSection, setEditingSection] = useState<PreschoolSection | null>(
    null,
  );
  const { saving, saveSection } = useInstitutionContentSave(
    "preschool",
    "Preschool info updated",
  );

  async function handleSave(nextData: PreschoolContent): Promise<boolean> {
    const ok = await saveSection(nextData);
    if (ok) setData(nextData);
    return ok;
  }

  const ageCriteria = data.ageCriteria ?? [];
  const testimonials = data.parentTestimonials ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daycare, Safety & Age Criteria"
        description="Manage play-based curriculum, daycare timings, CCTV policy, age calculator rules, and parent testimonials."
      />

      <div className="max-w-4xl space-y-5">
        {/* Curriculum, Ratio & Daycare */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Curriculum, Ratio &amp; Daycare
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Classroom ratio, daycare hours, learning philosophy, and holiday
                calendar
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("curriculum")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <dl className="grid gap-5 sm:grid-cols-3">
              <DetailItem
                label="Teacher-Child Ratio"
                value={data.teacherChildRatio}
              />
              <DetailItem label="Daycare Timings" value={data.daycareTimings} />
              <DocLinkItem
                label="Holiday Calendar"
                url={data.holidayCalendarUrl}
              />
            </dl>
            <dl className="grid gap-5 border-t border-border pt-4 sm:grid-cols-2">
              <DetailItem
                label="Curriculum Approach"
                value={data.curriculumApproach}
                multiline
              />
              <DetailItem
                label="Daycare & After-School"
                value={data.daycareDetails}
                multiline
              />
            </dl>
          </CardContent>
        </Card>

        {/* Safety, CCTV & Transport */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Safety, Hygiene, CCTV &amp; Pickup/Drop
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Campus security protocols and transport verification standards
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("safety")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="pt-5">
            <dl className="grid gap-5 sm:grid-cols-2">
              <DetailItem
                label="Safety & CCTV Policy"
                value={data.safetyAndCctvPolicy}
                multiline
              />
              <DetailItem
                label="Transport & Pickup-Drop"
                value={data.transportInfo}
                multiline
              />
            </dl>
          </CardContent>
        </Card>

        {/* Age Calculator Rules */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Age Calculator Criteria
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Powers the Admission Age Calculator on your public preschool
                website
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("ageCriteria")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="pt-5">
            {ageCriteria.length === 0 ? (
              <EmptySectionHint text="No age criteria rules configured yet." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {ageCriteria.map((rule, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-border bg-surface-muted/50 px-3.5 py-3"
                  >
                    <p className="text-xs font-semibold text-foreground">
                      {rule.programName || "Untitled"}
                    </p>
                    <p className="mt-1 text-xs text-primary tabular-nums">
                      {rule.minMonths}–{rule.maxMonths} months
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Parent Testimonials */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Parent Testimonials
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Verified quotes displayed on your public website
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditingSection("testimonials")}
            >
              Edit
            </Button>
          </CardHeader>
          <CardContent className="pt-5">
            {testimonials.length === 0 ? (
              <EmptySectionHint text="No parent testimonials added yet." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {testimonials.map((item, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-lg border border-border bg-surface-muted/40 p-3.5"
                  >
                    <p className="text-xs leading-relaxed text-foreground">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-semibold text-foreground">
                        {item.parentName || "Parent"}
                      </span>
                      {item.childProgram && (
                        <Badge
                          variant="secondary"
                          className="rounded-full text-[10px] font-medium"
                        >
                          {item.childProgram}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <PreschoolSectionSheet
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