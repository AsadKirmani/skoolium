"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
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
import { FormField, MediaUpload } from "@/components/admin/shared";
import {
  createEmptyFacultyForm,
  type FacultyFormValues,
  type FacultyItem,
} from "./types";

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
  const [form, setForm] = useState<FacultyFormValues>(createEmptyFacultyForm);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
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
      setForm(createEmptyFacultyForm());
    }
  }, [open, editing]);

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
            {editing ? `Edit ${editing.name}` : "Add Faculty Member"}
          </SheetTitle>
          <SheetDescription>
            Teacher profiles appear in the Faculty directory on your public
            website.
          </SheetDescription>
        </SheetHeader>

        <form
          id="faculty-sheet-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full Name" htmlFor="fac-name" required>
              <Input
                id="fac-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Dr. Meera Nair"
              />
            </FormField>

            <FormField label="Designation" htmlFor="fac-designation" required>
              <Input
                id="fac-designation"
                required
                value={form.designation}
                onChange={(e) =>
                  setForm({ ...form, designation: e.target.value })
                }
                placeholder="e.g. PGT Physics"
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Department" htmlFor="fac-dept">
              <Input
                id="fac-dept"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
                placeholder="e.g. Science"
              />
            </FormField>

            <FormField label="Qualification" htmlFor="fac-qual">
              <Input
                id="fac-qual"
                value={form.qualification}
                onChange={(e) =>
                  setForm({ ...form, qualification: e.target.value })
                }
                placeholder="e.g. M.Sc., B.Ed."
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Experience" htmlFor="fac-exp">
              <Input
                id="fac-exp"
                value={form.experience}
                onChange={(e) =>
                  setForm({ ...form, experience: e.target.value })
                }
                placeholder="e.g. 12 Years"
              />
            </FormField>

            <FormField
              label="Display Order"
              htmlFor="fac-order"
              hint="Lower numbers appear first"
            >
              <Input
                id="fac-order"
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) =>
                  setForm({ ...form, displayOrder: e.target.value })
                }
              />
            </FormField>
          </div>

          <FormField label="Profile Photo" hint="Optional portrait headshot">
            <MediaUpload
              purpose="faculty"
              kind="image"
              value={form.photoUrl}
              onChange={(photoUrl) =>
                setForm((prev) => ({ ...prev, photoUrl }))
              }
            />
          </FormField>

          <FormField label="Short Bio" htmlFor="fac-bio">
            <Textarea
              id="fac-bio"
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Teaching philosophy, specialization, or notable background..."
            />
          </FormField>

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
          <Button type="submit" form="faculty-sheet-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {editing ? "Save Changes" : "Add Faculty Member"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}