"use client";

import { useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import type { InstitutionContent } from "@/types/school";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField, MediaUpload, PageHeader } from "@/components/admin/shared";
import { useInstitutionContentSave } from "./use-institution-content";

type PreschoolContent = NonNullable<InstitutionContent["preschool"]>;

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

  const { saving, saveSection } = useInstitutionContentSave(
    "preschool",
    "Preschool info saved",
  );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await saveSection(data);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daycare, Safety & Age Criteria"
        description="Manage play-based curriculum, daycare timings, CCTV policy, age calculator rules, and parent testimonials."
        actions={
          <Button type="submit" form="preschool-content-form" disabled={saving}>
            {saving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            {saving ? "Saving..." : "Save Preschool Info"}
          </Button>
        }
      />

      <form
        id="preschool-content-form"
        onSubmit={handleSave}
        className="max-w-4xl space-y-6"
      >
        {/* Curriculum, Ratio & Daycare */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-sm font-semibold text-foreground">
              Curriculum, Ratio &amp; Daycare
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Core classroom ratios, extended care details, and holiday calendar.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Teacher-to-Child Ratio" htmlFor="pre-ratio">
                <Input
                  id="pre-ratio"
                  value={data.teacherChildRatio ?? ""}
                  onChange={(e) =>
                    setData({ ...data, teacherChildRatio: e.target.value })
                  }
                  placeholder="e.g. 1:8"
                />
              </FormField>

              <FormField label="Daycare Timings" htmlFor="pre-daycare-time">
                <Input
                  id="pre-daycare-time"
                  value={data.daycareTimings ?? ""}
                  onChange={(e) =>
                    setData({ ...data, daycareTimings: e.target.value })
                  }
                  placeholder="e.g. 8:30 AM – 6:30 PM"
                />
              </FormField>
            </div>

            <FormField label="Curriculum Approach" htmlFor="pre-curriculum">
              <Textarea
                id="pre-curriculum"
                rows={3}
                value={data.curriculumApproach ?? ""}
                onChange={(e) =>
                  setData({ ...data, curriculumApproach: e.target.value })
                }
                placeholder="Play-based / Montessori / activity-based curriculum details..."
              />
            </FormField>

            <FormField label="Daycare & After-School Care" htmlFor="pre-daycare">
              <Textarea
                id="pre-daycare"
                rows={2}
                value={data.daycareDetails ?? ""}
                onChange={(e) =>
                  setData({ ...data, daycareDetails: e.target.value })
                }
                placeholder="Daycare, meals, nap room, and extended care details..."
              />
            </FormField>

            <FormField
              label="Holiday Calendar PDF"
              hint="Optional downloadable annual holiday list"
            >
              <MediaUpload
                purpose="campus"
                kind="pdf"
                value={data.holidayCalendarUrl ?? ""}
                onChange={(holidayCalendarUrl) =>
                  setData((prev) => ({ ...prev, holidayCalendarUrl }))
                }
              />
            </FormField>
          </CardContent>
        </Card>

        {/* Safety, CCTV & Transport */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-sm font-semibold text-foreground">
              Safety, Hygiene, CCTV &amp; Pickup/Drop
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Reassure parents with verified campus security and transport
              standards.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <FormField label="Safety & CCTV Policy" htmlFor="pre-safety">
              <Textarea
                id="pre-safety"
                rows={3}
                value={data.safetyAndCctvPolicy ?? ""}
                onChange={(e) =>
                  setData({ ...data, safetyAndCctvPolicy: e.target.value })
                }
                placeholder="Safety, hygiene, CCTV monitoring & child protection policy..."
              />
            </FormField>

            <FormField label="Transport & Pickup-Drop" htmlFor="pre-transport">
              <Textarea
                id="pre-transport"
                rows={2}
                value={data.transportInfo ?? ""}
                onChange={(e) =>
                  setData({ ...data, transportInfo: e.target.value })
                }
                placeholder="Transport / GPS van & verified pickup-drop policy..."
              />
            </FormField>
          </CardContent>
        </Card>

        {/* Age Calculator Rules */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <CardTitle className="text-sm font-semibold text-foreground">
                Age Calculator Criteria (in Months)
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Powers the interactive Admission Age Calculator on your public
                website.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setData({
                  ...data,
                  ageCriteria: [
                    ...(data.ageCriteria ?? []),
                    { programName: "", minMonths: 24, maxMonths: 36 },
                  ],
                })
              }
            >
              <Plus className="size-3.5" />
              Add Rule
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {(data.ageCriteria ?? []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted/40 py-6 text-center text-xs text-muted-foreground">
                No age criteria rules added yet. Click &ldquo;Add Rule&rdquo; to
                configure programmes.
              </p>
            ) : (
              (data.ageCriteria ?? []).map((rule, idx) => (
                <div
                  key={idx}
                  className="grid items-center gap-2 rounded-lg border border-border bg-surface-muted/30 p-2.5 sm:grid-cols-12"
                >
                  <Input
                    value={rule.programName}
                    onChange={(e) => {
                      const next = [...(data.ageCriteria ?? [])];
                      next[idx] = { ...next[idx], programName: e.target.value };
                      setData({ ...data, ageCriteria: next });
                    }}
                    placeholder="Programme (e.g. Nursery)"
                    className="sm:col-span-5"
                  />
                  <Input
                    type="number"
                    min={6}
                    max={120}
                    value={rule.minMonths}
                    onChange={(e) => {
                      const next = [...(data.ageCriteria ?? [])];
                      next[idx] = {
                        ...next[idx],
                        minMonths: Number(e.target.value),
                      };
                      setData({ ...data, ageCriteria: next });
                    }}
                    placeholder="Min Months"
                    className="sm:col-span-3"
                  />
                  <Input
                    type="number"
                    min={6}
                    max={120}
                    value={rule.maxMonths}
                    onChange={(e) => {
                      const next = [...(data.ageCriteria ?? [])];
                      next[idx] = {
                        ...next[idx],
                        maxMonths: Number(e.target.value),
                      };
                      setData({ ...data, ageCriteria: next });
                    }}
                    placeholder="Max Months"
                    className="sm:col-span-3"
                  />
                  <div className="flex justify-end sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove rule"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setData({
                          ...data,
                          ageCriteria: (data.ageCriteria ?? []).filter(
                            (_, i) => i !== idx,
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Parent Testimonials */}
        <Card className="border-border bg-surface shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <CardTitle className="text-sm font-semibold text-foreground">
                Parent Testimonials
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Verified parent quotes showcased on your campus page.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setData({
                  ...data,
                  parentTestimonials: [
                    ...(data.parentTestimonials ?? []),
                    { parentName: "", childProgram: "", quote: "" },
                  ],
                })
              }
            >
              <Plus className="size-3.5" />
              Add Testimonial
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {(data.parentTestimonials ?? []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-border-strong bg-surface-muted/40 py-6 text-center text-xs text-muted-foreground">
                No testimonials added yet. Click &ldquo;Add Testimonial&rdquo;
                to share parent feedback.
              </p>
            ) : (
              (data.parentTestimonials ?? []).map((item, idx) => (
                <div
                  key={idx}
                  className="grid items-center gap-2 rounded-lg border border-border bg-surface-muted/30 p-2.5 sm:grid-cols-12"
                >
                  <Input
                    value={item.parentName}
                    onChange={(e) => {
                      const next = [...(data.parentTestimonials ?? [])];
                      next[idx] = { ...next[idx], parentName: e.target.value };
                      setData({ ...data, parentTestimonials: next });
                    }}
                    placeholder="Parent Name"
                    className="sm:col-span-3"
                  />
                  <Input
                    value={item.childProgram ?? ""}
                    onChange={(e) => {
                      const next = [...(data.parentTestimonials ?? [])];
                      next[idx] = {
                        ...next[idx],
                        childProgram: e.target.value,
                      };
                      setData({ ...data, parentTestimonials: next });
                    }}
                    placeholder="Programme (e.g. Nursery)"
                    className="sm:col-span-3"
                  />
                  <Input
                    value={item.quote}
                    onChange={(e) => {
                      const next = [...(data.parentTestimonials ?? [])];
                      next[idx] = { ...next[idx], quote: e.target.value };
                      setData({ ...data, parentTestimonials: next });
                    }}
                    placeholder="Parent feedback..."
                    className="sm:col-span-5"
                  />
                  <div className="flex justify-end sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove testimonial"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setData({
                          ...data,
                          parentTestimonials: (
                            data.parentTestimonials ?? []
                          ).filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            {saving ? "Saving..." : "Save Preschool Info"}
          </Button>
        </div>
      </form>
    </div>
  );
}