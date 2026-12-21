"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormInput, FormMediaUpload } from "@/components/admin/shared";
import {
  createEmptyAchievementForm,
  type AchievementFormValues,
} from "./types";

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || val.startsWith("/") || /^https?:\/\/.+/i.test(val),
    "Enter a valid image URL",
  );

const achievementFormSchema = z.object({
  groupLabel: z
    .string()
    .trim()
    .min(2, "Enter a group or category (at least 2 characters)")
    .max(80, "Group name is too long"),
  session: z
    .string()
    .trim()
    .min(4, "Enter academic session (e.g. 2025-26)")
    .max(20, "Academic session is too long"),
  studentName: z
    .string()
    .trim()
    .min(2, "Enter student name (at least 2 characters)")
    .max(100, "Student name is too long"),
  scoreOrTitle: z
    .string()
    .trim()
    .min(1, "Enter score or honour")
    .max(80, "Score or honour is too long"),
  rankBadge: z.string().trim().max(40, "Rank badge is too long"),
  displayOrder: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^\d+$/.test(val),
      "Enter a valid non-negative number",
    ),
  imageUrl: optionalUrl,
});

type AchievementSchemaValues = z.infer<typeof achievementFormSchema>;

interface AchievementFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultGroup?: string;
  saving: boolean;
  onSubmit: (values: AchievementFormValues) => Promise<boolean>;
}

export function AchievementFormDialog({
  open,
  onOpenChange,
  defaultGroup = "",
  saving,
  onSubmit,
}: AchievementFormDialogProps) {
  const { control, handleSubmit, reset } = useForm<AchievementSchemaValues>({
    resolver: zodResolver(achievementFormSchema),
    mode: "onTouched",
    defaultValues: createEmptyAchievementForm(defaultGroup),
  });

  useEffect(() => {
    if (open) {
      reset(createEmptyAchievementForm(defaultGroup));
    }
  }, [open, defaultGroup, reset]);

  async function handleFormSubmit(values: AchievementSchemaValues) {
    const base = createEmptyAchievementForm(defaultGroup);
    const ok = await onSubmit({
      ...base,
      ...values,
      displayOrder: values.displayOrder || "0",
    });
    if (ok) onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Achievement</DialogTitle>
          <DialogDescription>
            Showcase board toppers, competition winners, and student honours.
          </DialogDescription>
        </DialogHeader>

        <form
          id="achievement-form"
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4 py-1"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="groupLabel"
              label="Group / Category"
              placeholder="e.g. Class XII Toppers"
              required
              disabled={saving}
            />

            <FormInput
              control={control}
              name="session"
              label="Academic Session"
              placeholder="e.g. 2025-26"
              required
              disabled={saving}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="studentName"
              label="Student Name"
              placeholder="Full student name"
              required
              disabled={saving}
            />

            <FormInput
              control={control}
              name="scoreOrTitle"
              label="Score / Honour"
              placeholder="e.g. 98.6% Science"
              required
              disabled={saving}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="rankBadge"
              label="Rank Badge"
              hint="Optional highlight pill"
              placeholder="e.g. 1st Rank, Gold Medal"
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
            name="imageUrl"
            label="Student Photo"
            hint="Optional portrait photo for homepage cards"
            purpose="achievement"
            kind="image"
            disabled={saving}
          />
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form="achievement-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Add Achievement
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
