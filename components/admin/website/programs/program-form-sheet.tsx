"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import type { SchoolType } from "@/types/school";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { FormInput, FormTextarea } from "@/components/admin/shared";
import {
  createEmptyProgramForm,
  PROGRAM_TYPE_COPY,
  type ProgramFormValues,
  type ProgramItem,
} from "./types";

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || val.startsWith("/") || /^https?:\/\/.+/i.test(val),
    "Enter a valid URL starting with https:// or /",
  );

const programFormSchema = z.object({
  category: z
    .string()
    .trim()
    .min(2, "Enter a category (at least 2 characters)")
    .max(60, "Category is too long"),
  title: z
    .string()
    .trim()
    .min(2, "Enter title (at least 2 characters)")
    .max(120, "Title is too long"),
  eligibility: z.string().trim().max(150, "Eligibility text is too long"),
  durationOrAge: z.string().trim().max(80, "Text is too long"),
  feeSummary: z.string().trim().max(100, "Fee summary is too long"),
  intake: z.string().trim().max(80, "Intake text is too long"),
  description: z.string().trim().max(2000, "Description is too long"),
  syllabusUrl: optionalUrl,
  displayOrder: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^\d+$/.test(val),
      "Enter a valid non-negative number",
    ),
  isPublished: z.boolean(),
});

type ProgramSchemaValues = z.infer<typeof programFormSchema>;

interface ProgramFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schoolType: SchoolType;
  editing: ProgramItem | null;
  saving: boolean;
  onSubmit: (values: ProgramFormValues, editingId?: string) => Promise<boolean>;
}

export function ProgramFormSheet({
  open,
  onOpenChange,
  schoolType,
  editing,
  saving,
  onSubmit,
}: ProgramFormSheetProps) {
  const copy = PROGRAM_TYPE_COPY[schoolType];

  const { control, handleSubmit, reset } = useForm<ProgramSchemaValues>({
    resolver: zodResolver(programFormSchema),
    mode: "onTouched",
    defaultValues: createEmptyProgramForm(schoolType),
  });

  useEffect(() => {
    if (!open) return;
    if (editing) {
      reset({
        category: editing.category,
        title: editing.title,
        eligibility: editing.eligibility ?? "",
        durationOrAge: editing.durationOrAge ?? "",
        feeSummary: editing.feeSummary ?? "",
        intake: editing.intake ?? "",
        description: editing.description ?? "",
        syllabusUrl: editing.syllabusUrl ?? "",
        displayOrder: String(editing.displayOrder),
        isPublished: editing.isPublished,
      });
    } else {
      reset(createEmptyProgramForm(schoolType));
    }
  }, [open, editing, schoolType, reset]);

  async function handleFormSubmit(values: ProgramSchemaValues) {
    const ok = await onSubmit(
      {
        ...values,
        displayOrder: values.displayOrder || "0",
      },
      editing?.id,
    );
    if (ok) onOpenChange(false);
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-lg">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>
            {editing ? `Edit ${editing.title}` : copy.ctaLabel}
          </SheetTitle>
          <SheetDescription>{copy.pageDescription}</SheetDescription>
        </SheetHeader>

        <form
          id="program-sheet-form"
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="category"
              label={copy.categoryLabel}
              placeholder={copy.categoryPlaceholder}
              required
              disabled={saving}
            />

            <FormInput
              control={control}
              name="displayOrder"
              label="Display Order"
              hint="Lower numbers appear first"
              type="number"
              min={0}
              disabled={saving}
            />
          </div>

          <FormInput
            control={control}
            name="title"
            label={copy.titleLabel}
            placeholder={copy.titlePlaceholder}
            required
            disabled={saving}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="eligibility"
              label={copy.eligibilityLabel}
              placeholder={copy.eligibilityPlaceholder}
              disabled={saving}
            />

            <FormInput
              control={control}
              name="feeSummary"
              label="Fee Summary"
              placeholder="e.g. ₹4,500 / month"
              disabled={saving}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="durationOrAge"
              label={copy.durationLabel}
              placeholder={copy.durationPlaceholder}
              disabled={saving}
            />

            <FormInput
              control={control}
              name="intake"
              label="Seats / Intake"
              placeholder="e.g. 40 per section"
              disabled={saving}
            />
          </div>

          <FormInput
            control={control}
            name="syllabusUrl"
            label="Syllabus / Fee PDF URL"
            hint="Optional direct link to syllabus or fee schedule PDF"
            placeholder="https://..."
            disabled={saving}
          />

          <FormTextarea
            control={control}
            name="description"
            label="Curriculum & Highlights"
            rows={3}
            placeholder="Subjects offered, curriculum highlights..."
            disabled={saving}
          />

          <Controller
            control={control}
            name="isPublished"
            render={({ field }) => (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-foreground">
                    Publish on website
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Show this entry on your public academics page
                  </p>
                </div>
                <Switch
                  checked={field.value}
                  disabled={saving}
                  onCheckedChange={field.onChange}
                />
              </div>
            )}
          />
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
          <Button type="submit" form="program-sheet-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {editing ? "Save Changes" : copy.ctaLabel}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
