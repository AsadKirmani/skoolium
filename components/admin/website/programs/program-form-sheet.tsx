"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2 } from "lucide-react";
import type { SchoolType } from "@/types/school";
import { createProgramSchema } from "@/lib/validators";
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

type ProgramSchemaInput = z.input<typeof createProgramSchema>;
type ProgramSchemaOutput = z.output<typeof createProgramSchema>;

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

  const { control, handleSubmit, reset } = useForm<
    ProgramSchemaInput,
    unknown,
    ProgramSchemaOutput
  >({
    resolver: zodResolver(createProgramSchema),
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

  async function handleFormSubmit(values: ProgramSchemaOutput) {
    const ok = await onSubmit(
      {
        category: values.category,
        title: values.title,
        eligibility: values.eligibility ?? "",
        durationOrAge: values.durationOrAge ?? "",
        feeSummary: values.feeSummary ?? "",
        intake: values.intake ?? "",
        description: values.description ?? "",
        syllabusUrl: values.syllabusUrl ?? "",
        displayOrder: String(values.displayOrder),
        isPublished: values.isPublished,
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
            hint="Optional direct https:// link or /path to syllabus PDF"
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
                  checked={Boolean(field.value)}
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
