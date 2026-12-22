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
  type AchievementItem,
} from "./types";

const achievementDialogSchema = createAchievementSchema.omit({
  isPublished: true,
});

type AchievementSchemaInput = z.input<typeof achievementDialogSchema>;
type AchievementSchemaOutput = z.output<typeof achievementDialogSchema>;

interface AchievementFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem?: AchievementItem | null;
  defaultGroup?: string;
  saving: boolean;
  onSubmit: (values: AchievementFormValues) => Promise<boolean>;
}

function toFormValues(
  editingItem: AchievementItem | null | undefined,
  defaultGroup: string,
): AchievementSchemaInput {
  if (editingItem) {
    return {
      groupLabel: editingItem.groupLabel,
      session: editingItem.session,
      studentName: editingItem.studentName,
      scoreOrTitle: editingItem.scoreOrTitle,
      rankBadge: editingItem.rankBadge ?? "",
      imageUrl: editingItem.imageUrl ?? "",
      displayOrder: String(editingItem.displayOrder),
    };
  }
  const base = createEmptyAchievementForm(defaultGroup);
  return {
    groupLabel: base.groupLabel,
    session: base.session,
    studentName: base.studentName,
    scoreOrTitle: base.scoreOrTitle,
    rankBadge: base.rankBadge,
    imageUrl: base.imageUrl,
    displayOrder: base.displayOrder,
  };
}

export function AchievementFormDialog({
  open,
  onOpenChange,
  editingItem = null,
  defaultGroup = "",
  saving,
  onSubmit,
}: AchievementFormDialogProps) {
  const isEditing = Boolean(editingItem);

  const { control, handleSubmit, reset } = useForm<
    AchievementSchemaInput,
    unknown,
    AchievementSchemaOutput
  >({
    resolver: zodResolver(achievementDialogSchema),
    mode: "onTouched",
    defaultValues: toFormValues(editingItem, defaultGroup),
  });

  useEffect(() => {
    if (open) {
      reset(toFormValues(editingItem, defaultGroup));
    }
  }, [open, editingItem, defaultGroup, reset]);

  async function handleFormSubmit(values: AchievementSchemaOutput) {
    const ok = await onSubmit({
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
          <DialogTitle>
            {isEditing ? "Edit Achievement" : "Add Achievement"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update student details, rank badge, display order, or photo."
              : "Showcase board toppers, competition winners, and student honours. New entries start as drafts."}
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
            {isEditing ? "Save Changes" : "Add Achievement"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
