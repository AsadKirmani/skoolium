"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { SchoolType } from "@/types/school";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/admin/shared";
import {
  createEmptyProgramForm,
  PROGRAM_TYPE_COPY,
  type ProgramFormValues,
  type ProgramItem,
} from "./types";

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
  const [form, setForm] = useState<ProgramFormValues>(() =>
    createEmptyProgramForm(schoolType),
  );

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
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
      setForm(createEmptyProgramForm(schoolType));
    }
  }, [open, editing, schoolType]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onSubmit(form, editing?.id);
    if (ok) onOpenChange(false);
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col sm:max-w-lg"
      >
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>
            {editing ? `Edit ${editing.title}` : copy.ctaLabel}
          </SheetTitle>
          <SheetDescription>{copy.pageDescription}</SheetDescription>
        </SheetHeader>

        <form
          id="program-sheet-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={copy.categoryLabel} htmlFor="prog-category" required>
              <Input
                id="prog-category"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder={copy.categoryPlaceholder}
              />
            </FormField>

            <FormField
              label="Display Order"
              htmlFor="prog-order"
              hint="Lower numbers appear first"
            >
              <Input
                id="prog-order"
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) =>
                  setForm({ ...form, displayOrder: e.target.value })
                }
              />
            </FormField>
          </div>

          <FormField label={copy.titleLabel} htmlFor="prog-title" required>
            <Input
              id="prog-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={copy.titlePlaceholder}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={copy.eligibilityLabel} htmlFor="prog-eligibility">
              <Input
                id="prog-eligibility"
                value={form.eligibility}
                onChange={(e) =>
                  setForm({ ...form, eligibility: e.target.value })
                }
                placeholder={copy.eligibilityPlaceholder}
              />
            </FormField>

            <FormField label="Fee Summary" htmlFor="prog-fee">
              <Input
                id="prog-fee"
                value={form.feeSummary}
                onChange={(e) =>
                  setForm({ ...form, feeSummary: e.target.value })
                }
                placeholder="e.g. ₹4,500 / month"
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={copy.durationLabel} htmlFor="prog-duration">
              <Input
                id="prog-duration"
                value={form.durationOrAge}
                onChange={(e) =>
                  setForm({ ...form, durationOrAge: e.target.value })
                }
                placeholder={copy.durationPlaceholder}
              />
            </FormField>

            <FormField label="Seats / Intake" htmlFor="prog-intake">
              <Input
                id="prog-intake"
                value={form.intake}
                onChange={(e) => setForm({ ...form, intake: e.target.value })}
                placeholder="e.g. 40 per section"
              />
            </FormField>
          </div>

          <FormField
            label="Syllabus / Fee PDF URL"
            htmlFor="prog-syllabus"
            hint="Optional direct link to syllabus or fee schedule PDF"
          >
            <Input
              id="prog-syllabus"
              value={form.syllabusUrl}
              onChange={(e) =>
                setForm({ ...form, syllabusUrl: e.target.value })
              }
              placeholder="https://..."
            />
          </FormField>

          <FormField label="Curriculum & Highlights" htmlFor="prog-desc">
            <Textarea
              id="prog-desc"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Subjects offered, curriculum highlights..."
            />
          </FormField>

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
              checked={form.isPublished}
              onCheckedChange={(checked) =>
                setForm({ ...form, isPublished: checked })
              }
            />
          </div>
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