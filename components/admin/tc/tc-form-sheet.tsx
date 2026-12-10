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
import { DatePicker, FormField, MediaUpload } from "@/components/admin/shared";
import { createEmptyTcForm, type TcFormValues } from "./types";

interface TcFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving: boolean;
  onSubmit: (values: TcFormValues) => Promise<boolean>;
}

export function TcFormSheet({
  open,
  onOpenChange,
  saving,
  onSubmit,
}: TcFormSheetProps) {
  const [form, setForm] = useState<TcFormValues>(createEmptyTcForm);

  useEffect(() => {
    if (open) setForm(createEmptyTcForm());
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onSubmit(form);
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
          <SheetTitle>Add Transfer Certificate</SheetTitle>
          <SheetDescription>
            Verified certificates can be looked up by parents and institutions
            on your public TC verification page.
          </SheetDescription>
        </SheetHeader>

        <form
          id="tc-sheet-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="TC Number" htmlFor="tc-number" required>
              <Input
                id="tc-number"
                required
                value={form.tcNumber}
                onChange={(e) => setForm({ ...form, tcNumber: e.target.value })}
                placeholder="TC/2026/001"
              />
            </FormField>

            <FormField label="Admission Number" htmlFor="tc-admission" required>
              <Input
                id="tc-admission"
                required
                value={form.admissionNo}
                onChange={(e) =>
                  setForm({ ...form, admissionNo: e.target.value })
                }
                placeholder="ADM-101"
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Student Name" htmlFor="tc-student" required>
              <Input
                id="tc-student"
                required
                value={form.studentName}
                onChange={(e) =>
                  setForm({ ...form, studentName: e.target.value })
                }
                placeholder="Riya Verma"
              />
            </FormField>

            <FormField label="Father's Name" htmlFor="tc-father" required>
              <Input
                id="tc-father"
                required
                value={form.fatherName}
                onChange={(e) =>
                  setForm({ ...form, fatherName: e.target.value })
                }
                placeholder="Anil Verma"
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Class Last Studied" htmlFor="tc-class" required>
              <Input
                id="tc-class"
                required
                value={form.classLastStudied}
                onChange={(e) =>
                  setForm({ ...form, classLastStudied: e.target.value })
                }
                placeholder="Class X"
              />
            </FormField>

            <FormField label="Issue Date" htmlFor="tc-date" required>
              <DatePicker
                id="tc-date"
                value={form.issueDate}
                onChange={(issueDate) => setForm({ ...form, issueDate })}
              />
            </FormField>
          </div>

          <FormField
            label="Certificate PDF"
            hint="Optional scanned copy stored in private bucket"
          >
            <MediaUpload
              purpose="tc"
              kind="pdf"
              value={form.fileUrl}
              onChange={(fileUrl) =>
                setForm((prev) => ({ ...prev, fileUrl }))
              }
            />
          </FormField>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-foreground">
                Mark as Verified
              </p>
              <p className="text-[11px] text-muted-foreground">
                Allow this record to appear in public TC verification lookups
              </p>
            </div>
            <Switch
              checked={form.isVerified}
              onCheckedChange={(checked) =>
                setForm({ ...form, isVerified: checked })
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
          <Button type="submit" form="tc-sheet-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save TC Record
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}