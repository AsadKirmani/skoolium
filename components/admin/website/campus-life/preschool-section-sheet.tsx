"use client";

import { useEffect, useMemo } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Trash2 } from "lucide-react";
import type { InstitutionContent } from "@/types/school";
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

const ageRuleSchema = z
  .object({
    programName: z.string().trim().min(1, "Enter programme name").max(80),
    minMonths: z
      .string()
      .trim()
      .refine((v) => {
        const n = Number(v);
        return v !== "" && Number.isInteger(n) && n >= 6 && n <= 120;
      }, "Enter months between 6 and 120"),
    maxMonths: z
      .string()
      .trim()
      .refine((v) => {
        const n = Number(v);
        return v !== "" && Number.isInteger(n) && n >= 6 && n <= 120;
      }, "Enter months between 6 and 120"),
  })
  .refine((row) => Number(row.maxMonths) >= Number(row.minMonths), {
    path: ["maxMonths"],
    message: "Max months must be greater than or equal to min months",
  });

const looseAgeRuleSchema = z.object({
  programName: z.string(),
  minMonths: z.string(),
  maxMonths: z.string(),
});

const testimonialSchema = z.object({
  parentName: z.string().trim().min(2, "Enter parent name").max(80),
  childProgram: z.string().trim().max(60),
  quote: z.string().trim().min(5, "Enter parent feedback").max(500),
});

const looseTestimonialSchema = z.object({
  parentName: z.string(),
  childProgram: z.string(),
  quote: z.string(),
});

function buildPreschoolSchema(section: PreschoolSection | null) {
  return z.object({
    teacherChildRatio: z.string().trim().max(40, "Ratio is too long"),
    daycareTimings: z.string().trim().max(80, "Timings text is too long"),
    curriculumApproach: z.string().trim().max(1500, "Text is too long"),
    daycareDetails: z.string().trim().max(1500, "Text is too long"),
    holidayCalendarUrl: z.string().trim(),
    safetyAndCctvPolicy: z.string().trim().max(2000, "Text is too long"),
    transportInfo: z.string().trim().max(1500, "Text is too long"),
    ageCriteria: z.array(
      section === "ageCriteria" ? ageRuleSchema : looseAgeRuleSchema,
    ),
    parentTestimonials: z.array(
      section === "testimonials" ? testimonialSchema : looseTestimonialSchema,
    ),
  });
}

type PreschoolFormValues = z.infer<ReturnType<typeof buildPreschoolSchema>>;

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

function toFormValues(data: PreschoolContent): PreschoolFormValues {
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
  const schema = useMemo(() => buildPreschoolSchema(section), [section]);

  const { control, handleSubmit, reset } = useForm<PreschoolFormValues>({
    resolver: zodResolver(schema),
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

  async function onSubmit(values: PreschoolFormValues) {
    const payload: PreschoolContent = {
      ...data,
      teacherChildRatio: values.teacherChildRatio,
      daycareTimings: values.daycareTimings,
      curriculumApproach: values.curriculumApproach,
      daycareDetails: values.daycareDetails,
      holidayCalendarUrl: values.holidayCalendarUrl,
      safetyAndCctvPolicy: values.safetyAndCctvPolicy,
      transportInfo: values.transportInfo,
      ageCriteria: values.ageCriteria.map((r) => ({
        programName: r.programName,
        minMonths: Number(r.minMonths),
        maxMonths: Number(r.maxMonths),
      })),
      parentTestimonials: values.parentTestimonials.map((t) => ({
        parentName: t.parentName,
        childProgram: t.childProgram,
        quote: t.quote,
      })),
    };

    const ok = await onSave(payload);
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
          onSubmit={handleSubmit(onSubmit)}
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
