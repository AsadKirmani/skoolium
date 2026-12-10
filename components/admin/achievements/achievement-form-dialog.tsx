"use client";

import { useEffect, useState } from "react";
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
import { Input } from "@/components/ui/input";
import { FormField, MediaUpload } from "@/components/admin/shared";
import {
  createEmptyAchievementForm,
  type AchievementFormValues,
} from "./types";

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
  const [form, setForm] = useState<AchievementFormValues>(() =>
    createEmptyAchievementForm(defaultGroup),
  );

  useEffect(() => {
    if (open) {
      setForm(createEmptyAchievementForm(defaultGroup));
    }
  }, [open, defaultGroup]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onSubmit(form);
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
          onSubmit={handleSubmit}
          className="space-y-4 py-1"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Group / Category" htmlFor="ach-group" required>
              <Input
                id="ach-group"
                required
                value={form.groupLabel}
                onChange={(e) =>
                  setForm({ ...form, groupLabel: e.target.value })
                }
                placeholder="e.g. Class XII Toppers"
              />
            </FormField>

            <FormField label="Academic Session" htmlFor="ach-session" required>
              <Input
                id="ach-session"
                required
                value={form.session}
                onChange={(e) => setForm({ ...form, session: e.target.value })}
                placeholder="e.g. 2025-26"
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Student Name" htmlFor="ach-student" required>
              <Input
                id="ach-student"
                required
                value={form.studentName}
                onChange={(e) =>
                  setForm({ ...form, studentName: e.target.value })
                }
                placeholder="Full student name"
              />
            </FormField>

            <FormField label="Score / Honour" htmlFor="ach-score" required>
              <Input
                id="ach-score"
                required
                value={form.scoreOrTitle}
                onChange={(e) =>
                  setForm({ ...form, scoreOrTitle: e.target.value })
                }
                placeholder="e.g. 98.6% Science"
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Rank Badge"
              htmlFor="ach-rank"
              hint="Optional highlight pill"
            >
              <Input
                id="ach-rank"
                value={form.rankBadge}
                onChange={(e) =>
                  setForm({ ...form, rankBadge: e.target.value })
                }
                placeholder="e.g. 1st Rank, Gold Medal"
              />
            </FormField>

            <FormField
              label="Display Order"
              htmlFor="ach-order"
              hint="Lower numbers appear first"
            >
              <Input
                id="ach-order"
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) =>
                  setForm({ ...form, displayOrder: e.target.value })
                }
              />
            </FormField>
          </div>

          <FormField
            label="Student Photo"
            hint="Optional portrait photo for homepage cards"
          >
            <MediaUpload
              purpose="achievement"
              kind="image"
              value={form.imageUrl}
              onChange={(imageUrl) =>
                setForm((prev) => ({ ...prev, imageUrl }))
              }
            />
          </FormField>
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