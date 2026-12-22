"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2 } from "lucide-react";
import { createFacultySchema } from "@/lib/validators";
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
import {
  FormInput,
  FormMediaUpload,
  FormTextarea,
} from "@/components/admin/shared";
import {
  createEmptyFacultyForm,
  type FacultyFormValues,
  type FacultyItem,
} from "./types";

type FacultySchemaInput = z.input<typeof createFacultySchema>;
type FacultySchemaOutput = z.output<typeof createFacultySchema>;

interface FacultyFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: FacultyItem | null;
  saving: boolean;
  onSubmit: (values: FacultyFormValues, editingId?: string) => Promise<boolean>;
}

export function FacultyFormSheet({
  open,
  onOpenChange,
  editing,
  saving,
  onSubmit,
}: FacultyFormSheetProps) {
  const { control, handleSubmit, reset } = useForm<
    FacultySchemaInput,
    unknown,
    FacultySchemaOutput
  >({
    resolver: zodResolver(createFacultySchema),
    mode: "onTouched",
    defaultValues: createEmptyFacultyForm(),
  });

  useEffect(() => {
    if (!open) return;
    if (editing) {
      reset({
        name: editing.name,
        designation: editing.designation,
        department: editing.department ?? "",
        qualification: editing.qualification ?? "",
        experience: editing.experience ?? "",
        photoUrl: editing.photoUrl ?? "",
        bio: editing.bio ?? "",
        displayOrder: String(editing.displayOrder),
        isPublished: editing.isPublished,
      });
    } else {
      reset(createEmptyFacultyForm());
    }
  }, [open, editing, reset]);

  async function handleFormSubmit(values: FacultySchemaOutput) {
    const ok = await onSubmit(
      {
        name: values.name,
        designation: values.designation,
        department: values.department ?? "",
        qualification: values.qualification ?? "",
        experience: values.experience ?? "",
        photoUrl: values.photoUrl ?? "",
        bio: values.bio ?? "",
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
            {editing ? `Edit ${editing.name}` : "Add Faculty Member"}
          </SheetTitle>
          <SheetDescription>
            Teacher profiles appear in the Faculty directory on your public
            website.
          </SheetDescription>
        </SheetHeader>

        <form
          id="faculty-sheet-form"
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="name"
              label="Full Name"
              placeholder="e.g. Dr. Meera Nair"
              required
              disabled={saving}
            />

            <FormInput
              control={control}
              name="designation"
              label="Designation"
              placeholder="e.g. PGT Physics"
              required
              disabled={saving}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="department"
              label="Department"
              placeholder="e.g. Science"
              disabled={saving}
            />

            <FormInput
              control={control}
              name="qualification"
              label="Qualification"
              placeholder="e.g. M.Sc., B.Ed."
              disabled={saving}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="experience"
              label="Experience"
              placeholder="e.g. 12 Years"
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

          <FormMediaUpload
            control={control}
            name="photoUrl"
            label="Profile Photo"
            hint="Optional portrait headshot"
            purpose="faculty"
            kind="image"
            disabled={saving}
          />

          <FormTextarea
            control={control}
            name="bio"
            label="Short Bio"
            rows={3}
            placeholder="Teaching philosophy, specialization, or notable background..."
            disabled={saving}
          />

          <Controller
            control={control}
            name="isPublished"
            render={({ field }) => (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-foreground">
                    Publish profile
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Display this member on the public faculty page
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
          <Button type="submit" form="faculty-sheet-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {editing ? "Save Changes" : "Add Faculty Member"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}