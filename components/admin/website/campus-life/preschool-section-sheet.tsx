"use client";

import { useEffect } from "react";
import { type FieldErrors, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import type { InstitutionContent } from "@/types/school";
import { preschoolInstitutionContentSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  FormInput,
  FormMediaUpload,
  FormTextarea,
} from "@/components/admin/shared";

export type PreschoolContent = NonNullable<InstitutionContent["preschool"]>;
export type PreschoolSection =
  "curriculum" | "safety" | "ageCriteria" | "testimonials";

const preschoolShape = preschoolInstitutionContentSchema.shape;

const preschoolFormSchema = z.object({
  teacherChildRatio: preschoolShape.teacherChildRatio,
  daycareTimings: preschoolShape.daycareTimings,
  curriculumApproach: preschoolShape.curriculumApproach,
  daycareDetails: preschoolShape.daycareDetails,
  holidayCalendarUrl: preschoolShape.holidayCalendarUrl,
  safetyAndCctvPolicy: preschoolShape.safetyAndCctvPolicy,
  transportInfo: preschoolShape.transportInfo,
  ageCriteria: preschoolShape.ageCriteria.unwrap(),
  parentTestimonials: preschoolShape.parentTestimonials.unwrap(),
});

type PreschoolFormInput = z.input<typeof preschoolFormSchema>;
type PreschoolFormOutput = z.output<typeof preschoolFormSchema>;

const SECTION_FIELDS: Record<PreschoolSection, (keyof PreschoolFormInput)[]> = {
  curriculum: [
    "teacherChildRatio",
    "daycareTimings",
    "curriculumApproach",
    "daycareDetails",
    "holidayCalendarUrl",
  ],
  safety: ["safetyAndCctvPolicy", "transportInfo"],
  ageCriteria: ["ageCriteria"],
  testimonials: ["parentTestimonials"],
};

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
    description:
      "Add or update parent quotes showcased on your public website.",
  },
};

function getFirstErrorMessage(err: unknown): string | null {
  if (!err || typeof err !== "object") return null;
  if ("message" in err && typeof err.message === "string" && err.message) {
    return err.message;
  }
  for (const val of Object.values(err)) {
    const found = getFirstErrorMessage(val);
    if (found) return found;
  }
  return null;
}

function toFormValues(data: PreschoolContent): PreschoolFormInput {
  return {
    teacherChildRatio: data.teacherChildRatio ?? "",
    daycareTimings: data.daycareTimings ?? "",
    curriculumApproach: data.curriculumApproach ?? "",
    daycareDetails: data.daycareDetails ?? "",
    holidayCalendarUrl: data.holidayCalendarUrl ?? "",
    safetyAndCctvPolicy: data.safetyAndCctvPolicy ?? "",
    transportInfo: data.transportInfo ?? "",
    ageCriteria: (data.ageCriteria ?? []).map((r) => ({
      programName: r.programName ?? "",
      minMonths: String(r.minMonths ?? 24),
      maxMonths: String(r.maxMonths ?? 36),
    })),
    parentTestimonials: (data.parentTestimonials ?? []).map((t) => ({
      parentName: t.parentName ?? "",
      childProgram: t.childProgram ?? "",
      quote: t.quote ?? "",
    })),
  };
}

export function PreschoolSectionSheet({
  section,
  onOpenChange,
  data,
  saving,
  onSave,
}: PreschoolSectionSheetProps) {
  const { control, handleSubmit, reset } = useForm<
    PreschoolFormInput,
    unknown,
    PreschoolFormOutput
  >({
    resolver: zodResolver(preschoolFormSchema),
    mode: "onTouched",
    defaultValues: toFormValues(data),
  });

  const ageArray = useFieldArray({ control, name: "ageCriteria" });
  const testimonialArray = useFieldArray({
    control,
    name: "parentTestimonials",
  });

  useEffect(() => {
    if (section) reset(toFormValues(data));
  }, [section, data, reset]);

  async function onSubmit(values: PreschoolFormOutput) {
    const payload: PreschoolContent = {
      ...data,
      teacherChildRatio: values.teacherChildRatio ?? "",
      daycareTimings: values.daycareTimings ?? "",
      curriculumApproach: values.curriculumApproach ?? "",
      daycareDetails: values.daycareDetails ?? "",
      holidayCalendarUrl: values.holidayCalendarUrl ?? "",
      safetyAndCctvPolicy: values.safetyAndCctvPolicy ?? "",
      transportInfo: values.transportInfo ?? "",
      ageCriteria: values.ageCriteria,
      parentTestimonials: values.parentTestimonials.map((t) => ({
        parentName: t.parentName,
        childProgram: t.childProgram ?? "",
        quote: t.quote,
      })),
    };

    const ok = await onSave(payload);
    if (ok) onOpenChange(false);
  }

  function onInvalid(errors: FieldErrors<PreschoolFormInput>) {
    if (!section) return;
    const hasActiveSectionError = SECTION_FIELDS[section].some(
      (key) => key in errors,
    );
    if (!hasActiveSectionError) {
      toast.error(
        getFirstErrorMessage(errors) ||
          "Another preschool section has invalid data. Please review and fix it.",
      );
    }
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
          onSubmit={handleSubmit(onSubmit, onInvalid)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          {section === "curriculum" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name="teacherChildRatio"
                  label="Teacher-to-Child Ratio"
                  placeholder="e.g. 1:8"
                  disabled={saving}
                />

                <FormInput
                  control={control}
                  name="daycareTimings"
                  label="Daycare Timings"
                  placeholder="e.g. 8:30 AM – 6:30 PM"
                  disabled={saving}
                />
              </div>

              <FormTextarea
                control={control}
                name="curriculumApproach"
                label="Curriculum Approach"
                rows={3}
                placeholder="Play-based / Montessori / activity-based learning details..."
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="daycareDetails"
                label="Daycare & After-School Care"
                rows={3}
                placeholder="Meals, nap room, and extended care details..."
                disabled={saving}
              />

              <FormMediaUpload
                control={control}
                name="holidayCalendarUrl"
                label="Holiday Calendar PDF"
                hint="Optional downloadable annual holiday list"
                purpose="campus"
                kind="pdf"
                disabled={saving}
              />
            </>
          )}

          {section === "safety" && (
            <>
              <FormTextarea
                control={control}
                name="safetyAndCctvPolicy"
                label="Safety & CCTV Policy"
                rows={4}
                placeholder="Safety, hygiene, CCTV monitoring & child protection policy..."
                disabled={saving}
              />

              <FormTextarea
                control={control}
                name="transportInfo"
                label="Transport & Pickup-Drop"
                rows={3}
                placeholder="GPS van tracking & verified pickup-drop policy..."
                disabled={saving}
              />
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
                  disabled={saving}
                  onClick={() =>
                    ageArray.append({
                      programName: "",
                      minMonths: "24",
                      maxMonths: "36",
                    })
                  }
                >
                  Add Rule
                </Button>
              </div>

              {ageArray.fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Rule #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove rule"
                      disabled={saving}
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() => ageArray.remove(idx)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <FormInput
                    control={control}
                    name={`ageCriteria.${idx}.programName`}
                    label="Programme"
                    placeholder="e.g. Nursery"
                    required
                    disabled={saving}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <FormInput
                      control={control}
                      name={`ageCriteria.${idx}.minMonths`}
                      label="Min Months"
                      type="number"
                      min={6}
                      max={120}
                      required
                      disabled={saving}
                    />
                    <FormInput
                      control={control}
                      name={`ageCriteria.${idx}.maxMonths`}
                      label="Max Months"
                      type="number"
                      min={6}
                      max={120}
                      required
                      disabled={saving}
                    />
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
                  disabled={saving}
                  onClick={() =>
                    testimonialArray.append({
                      parentName: "",
                      childProgram: "",
                      quote: "",
                    })
                  }
                >
                  Add Testimonial
                </Button>
              </div>

              {testimonialArray.fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Testimonial #{idx + 1}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title="Remove testimonial"
                      disabled={saving}
                      className="text-error hover:bg-error-subtle hover:text-error"
                      onClick={() => testimonialArray.remove(idx)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormInput
                      control={control}
                      name={`parentTestimonials.${idx}.parentName`}
                      label="Parent Name"
                      placeholder="e.g. Neha Verma"
                      required
                      disabled={saving}
                    />
                    <FormInput
                      control={control}
                      name={`parentTestimonials.${idx}.childProgram`}
                      label="Programme"
                      placeholder="e.g. Nursery"
                      disabled={saving}
                    />
                  </div>

                  <FormTextarea
                    control={control}
                    name={`parentTestimonials.${idx}.quote`}
                    label="Feedback"
                    rows={2}
                    placeholder="Parent feedback..."
                    required
                    disabled={saving}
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
          <Button type="submit" form="preschool-section-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
