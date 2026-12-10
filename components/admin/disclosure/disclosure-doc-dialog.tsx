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
import { EMPTY_DOC_FORM, type DisclosureDocFormValues } from "./types";

interface DisclosureDocDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving: boolean;
  onSubmit: (values: DisclosureDocFormValues) => Promise<boolean>;
}

export function DisclosureDocDialog({
  open,
  onOpenChange,
  saving,
  onSubmit,
}: DisclosureDocDialogProps) {
  const [form, setForm] = useState<DisclosureDocFormValues>(EMPTY_DOC_FORM);

  useEffect(() => {
    if (open) setForm(EMPTY_DOC_FORM);
  }, [open]);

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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Statutory Document</DialogTitle>
          <DialogDescription>
            Upload official PDFs such as affiliation certificates, safety NOCs,
            or fee schedules.
          </DialogDescription>
        </DialogHeader>

        <form
          id="disclosure-doc-form"
          onSubmit={handleSubmit}
          className="space-y-4 py-1"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Code" htmlFor="doc-code" required>
              <Input
                id="doc-code"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. B.1"
              />
            </FormField>

            <FormField
              label="Document Title"
              htmlFor="doc-title"
              required
              className="sm:col-span-2"
            >
              <Input
                id="doc-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Fire Safety NOC"
              />
            </FormField>
          </div>

          <FormField label="PDF Document" required>
            <MediaUpload
              purpose="disclosure"
              kind="pdf"
              value={form.fileUrl}
              onChange={(fileUrl) => setForm((prev) => ({ ...prev, fileUrl }))}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="File Size Label"
              htmlFor="doc-size"
              hint="Optional label shown next to download link"
            >
              <Input
                id="doc-size"
                value={form.fileSizeLabel}
                onChange={(e) =>
                  setForm({ ...form, fileSizeLabel: e.target.value })
                }
                placeholder="e.g. 1.2 MB"
              />
            </FormField>

            <FormField
              label="Display Order"
              htmlFor="doc-order"
              hint="Lower numbers appear first"
            >
              <Input
                id="doc-order"
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) =>
                  setForm({ ...form, displayOrder: e.target.value })
                }
              />
            </FormField>
          </div>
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
          <Button
            type="submit"
            form="disclosure-doc-form"
            disabled={saving || !form.fileUrl}
          >
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Add Document
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}