"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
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

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || val.startsWith("/") || /^https?:\/\/.+/i.test(val),
    "Enter a valid image URL",
  );

const facultyFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter full name (at least 2 characters)")
    .max(100, "Name is too long"),
  designation: z
    .string()
    .trim()
    .min(2, "Enter designation (e.g. PGT Physics)")
    .max(80, "Designation is too long"),
  department: z.string().trim().max(80, "Department is too long"),
  qualification: z.string().trim().max(120, "Qualification is too long"),
  experience: z.string().trim().max(60, "Experience text is too long"),
  photoUrl: optionalUrl,
  bio: z.string().trim().max(1500, "Bio is too long"),
  displayOrder: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^\d+$/.test(val),
      "Enter a valid non-negative number",
    ),
  isPublished: z.boolean(),
});

type FacultySchemaValues = z.infer<typeof facultyFormSchema>;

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
  const { control, handleSubmit, reset } = useForm<FacultySchemaValues>({
    resolver: zodResolver(facultyFormSchema),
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

  async function handleFormSubmit(values: FacultySchemaValues) {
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
          <Button type="submit" form="faculty-sheet-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {editing ? "Save Changes" : "Add Faculty Member"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
