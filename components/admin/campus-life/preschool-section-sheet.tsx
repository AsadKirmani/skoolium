"use client";

import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import type { InstitutionContent } from "@/types/school";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { FormField, MediaUpload } from "@/components/admin/shared";

export type PreschoolContent = NonNullable<InstitutionContent["preschool"]>;
export type PreschoolSection =
  | "curriculum"
  | "safety"
  | "ageCriteria"
  | "testimonials";

interface PreschoolSectionSheetProps {
  section: PreschoolSection | null;
  onOpenChange: (open: boolean) => void;
  data: PreschoolContent;
  saving: boolean;
  onSave: (nextData: PreschoolContent) => Promise<boolean>;
}

const SECTION_META: Record<
  PreschoolSection,
  { title: string; description: string }
> = {
  curriculum: {
    title: "Edit Curriculum, Ratio & Daycare",
    description:
      "Update teacher ratio, daycare timings, learning approach, and holiday calendar.",
  },
  safety: {
    title: "Edit Safety, CCTV & Transport",
    description:
      "Update child safety protocols, CCTV coverage, and verified pickup-drop policy.",
  },
  ageCriteria: {
    title: "Edit Age Calculator Criteria",
    description:
      "Configure minimum and maximum age in months for each preschool programme.",
  },
  testimonials: {
    title: "Edit Parent Testimonials",
    description: "Add or update parent quotes showcased on your public website.",
  },
};

export function PreschoolSectionSheet({
  section,
  onOpenChange,
  data,
  saving,
  onSave,
}: PreschoolSectionSheetProps) {
  const [draft, setDraft] = useState<PreschoolContent>(data);

  useEffect(() => {
    if (section) setDraft(data);
  }, [section, data]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onSave(draft);
    if (ok) onOpenChange(false);
  }

  const meta = section ? SECTION_META[section] : null;

  return (
    <Sheet
      open={Boolean(section)}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-lg">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>{meta?.title}</SheetTitle>
          <SheetDescription>{meta?.description}</SheetDescription>
        </SheetHeader>

        <form
          id="preschool-section-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "curriculum" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Teacher-to-Child Ratio" htmlFor="pre-ratio">
                  <Input
                    id="pre-ratio"
                    value={draft.teacherChildRatio ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, teacherChildRatio: e.target.value })
                    }
                    placeholder="e.g. 1:8"
                  />
                </FormField>

                <FormField label="Daycare Timings" htmlFor="pre-daycare-time">
                  <Input
                    id="pre-daycare-time"
                    value={draft.daycareTimings ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, daycareTimings: e.target.value })
                    }
                    placeholder="e.g. 8:30 AM – 6:30 PM"
                  />
                </FormField>
              </div>

              <FormField label="Curriculum Approach" htmlFor="pre-curriculum">
                <Textarea
                  id="pre-curriculum"
                  rows={3}
                  value={draft.curriculumApproach ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, curriculumApproach: e.target.value })
                  }
                  placeholder="Play-based / Montessori / activity-based learning details..."
                />
              </FormField>

              <FormField label="Daycare & After-School Care" htmlFor="pre-care">
                <Textarea
                  id="pre-care"
                  rows={3}
                  value={draft.daycareDetails ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, daycareDetails: e.target.value })
                  }
                  placeholder="Meals, nap room, and extended care details..."
                />
              </FormField>

              <FormField
                label="Holiday Calendar PDF"
                hint="Optional downloadable annual holiday list"
              >
                <MediaUpload
                  purpose="campus"
                  kind="pdf"
                  value={draft.holidayCalendarUrl ?? ""}
                  onChange={(holidayCalendarUrl) =>
                    setDraft((prev) => ({ ...prev, holidayCalendarUrl }))
                  }
                />
              </FormField>
            </>
          )}

          {section === "safety" && (
            <>
              <FormField label="Safety & CCTV Policy" htmlFor="pre-safety">
                <Textarea
                  id="pre-safety"
                  rows={4}
                  value={draft.safetyAndCctvPolicy ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, safetyAndCctvPolicy: e.target.value })
                  }
                  placeholder="Safety, hygiene, CCTV monitoring & child protection policy..."
                />
              </FormField>

              <FormField label="Transport & Pickup-Drop" htmlFor="pre-van">
                <Textarea
                  id="pre-van"
                  rows={3}
                  value={draft.transportInfo ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, transportInfo: e.target.value })
                  }
                  placeholder="GPS van tracking & verified pickup-drop policy..."
                />
              </FormField>
            </>
          )}

          {section === "ageCriteria" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  Age bands in months
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      ageCriteria: [
                        ...(draft.ageCriteria ?? []),
                        { programName: "", minMonths: 24, maxMonths: 36 },
                      ],
                    })
                  }
                >
                  Add Rule
                </Button>
              </div>

              {(draft.ageCriteria ?? []).map((rule, idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={rule.programName}
                      onChange={(e) => {
                        const next = [...(draft.ageCriteria ?? [])];
                        next[idx] = {
                          ...next[idx],
                          programName: e.target.value,
                        };
                        setDraft({ ...draft, ageCriteria: next });
                      }}
                      placeholder="Programme (e.g. Nursery)"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove rule"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          ageCriteria: (draft.ageCriteria ?? []).filter(
                            (_, i) => i !== idx,
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <FormField label="Min Months">
                      <Input
                        type="number"
                        min={6}
                        max={120}
                        value={rule.minMonths}
                        onChange={(e) => {
                          const next = [...(draft.ageCriteria ?? [])];
                          next[idx] = {
                            ...next[idx],
                            minMonths: Number(e.target.value),
                          };
                          setDraft({ ...draft, ageCriteria: next });
                        }}
                      />
                    </FormField>
                    <FormField label="Max Months">
                      <Input
                        type="number"
                        min={6}
                        max={120}
                        value={rule.maxMonths}
                        onChange={(e) => {
                          const next = [...(draft.ageCriteria ?? [])];
                          next[idx] = {
                            ...next[idx],
                            maxMonths: Number(e.target.value),
                          };
                          setDraft({ ...draft, ageCriteria: next });
                        }}
                      />
                    </FormField>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === "testimonials" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  Parent quotes
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      parentTestimonials: [
                        ...(draft.parentTestimonials ?? []),
                        { parentName: "", childProgram: "", quote: "" },
                      ],
                    })
                  }
                >
                  Add Testimonial
                </Button>
              </div>

              {(draft.parentTestimonials ?? []).map((item, idx) => (
                <div
                  key={idx}
                  className="space-y-2.5 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={item.parentName}
                      onChange={(e) => {
                        const next = [...(draft.parentTestimonials ?? [])];
                        next[idx] = {
                          ...next[idx],
                          parentName: e.target.value,
                        };
                        setDraft({ ...draft, parentTestimonials: next });
                      }}
                      placeholder="Parent Name"
                    />
                    <Input
                      value={item.childProgram ?? ""}
                      onChange={(e) => {
                        const next = [...(draft.parentTestimonials ?? [])];
                        next[idx] = {
                          ...next[idx],
                          childProgram: e.target.value,
                        };
                        setDraft({ ...draft, parentTestimonials: next });
                      }}
                      placeholder="Programme (e.g. Nursery)"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove testimonial"
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          parentTestimonials: (
                            draft.parentTestimonials ?? []
                          ).filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <Textarea
                    rows={2}
                    value={item.quote}
                    onChange={(e) => {
                      const next = [...(draft.parentTestimonials ?? [])];
                      next[idx] = { ...next[idx], quote: e.target.value };
                      setDraft({ ...draft, parentTestimonials: next });
                    }}
                    placeholder="Parent feedback..."
                  />
                </div>
              ))}
            </div>
          )}
        </form>

        <SheetFooter className="border-t border-border bg-surface-muted/50 px-4 py-3">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="preschool-section-form"
            disabled={saving}
          >
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}