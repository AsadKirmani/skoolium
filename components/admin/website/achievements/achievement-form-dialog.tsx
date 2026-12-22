"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2 } from "lucide-react";
import { createAchievementSchema } from "@/lib/validators";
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

type AchievementSchemaInput = z.input<typeof createAchievementSchema>;
type AchievementSchemaOutput = z.output<typeof createAchievementSchema>;

interface AchievementFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultGroup?: string;
  saving: boolean;
  onSubmit: (values: AchievementFormValues) => Promise<boolean>;
}

function toFormValues(defaultGroup: string): AchievementSchemaInput {
  const base = createEmptyAchievementForm(defaultGroup);
  return {
    groupLabel: base.groupLabel ?? defaultGroup,
    session: base.session ?? "",
    studentName: base.studentName ?? "",
    scoreOrTitle: base.scoreOrTitle ?? "",
    rankBadge: base.rankBadge ?? "",
    imageUrl: base.imageUrl ?? "",
    displayOrder: base.displayOrder ?? "0",
  };
}

export function AchievementFormDialog({
  open,
  onOpenChange,
  defaultGroup = "",
  saving,
  onSubmit,
}: AchievementFormDialogProps) {
  const { control, handleSubmit, reset } = useForm<
    AchievementSchemaInput,
    unknown,
    AchievementSchemaOutput
  >({
    resolver: zodResolver(createAchievementSchema),
    mode: "onTouched",
    defaultValues: toFormValues(defaultGroup),
  });

  useEffect(() => {
    if (open) {
      reset(toFormValues(defaultGroup));
    }
  }, [open, defaultGroup, reset]);

  async function handleFormSubmit(values: AchievementSchemaOutput) {
    const base = createEmptyAchievementForm(defaultGroup);
    const ok = await onSubmit({
      ...base,
      groupLabel: values.groupLabel,
      session: values.session,
      studentName: values.studentName,
      scoreOrTitle: values.scoreOrTitle,
      rankBadge: values.rankBadge ?? "",
      imageUrl: values.imageUrl ?? "",
      displayOrder: String(values.displayOrder),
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
