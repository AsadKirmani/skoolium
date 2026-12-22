"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2 } from "lucide-react";
import { createDisclosureDocSchema } from "@/lib/validators";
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
  type DisclosureDocFormValues,
  type DisclosureDoc,
} from "./types";

type DisclosureDocInput = z.input<typeof createDisclosureDocSchema>;
type DisclosureDocOutput = z.output<typeof createDisclosureDocSchema>;

const EMPTY_DOC_FORM: DisclosureDocInput = {
  code: "",
  title: "",
  fileUrl: "",
  fileSizeLabel: "",
  displayOrder: "0",
};

interface DisclosureDocDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: DisclosureDoc | null;
  saving: boolean;
  onSubmit: (
    values: DisclosureDocFormValues,
    editingId?: string,
  ) => Promise<boolean>;
}

export function DisclosureDocDialog({
  open,
  onOpenChange,
  editing = null,
  saving,
  onSubmit,
}: DisclosureDocDialogProps) {
  const { control, handleSubmit, reset } = useForm<
    DisclosureDocInput,
    unknown,
    DisclosureDocOutput
  >({
    resolver: zodResolver(createDisclosureDocSchema),
    mode: "onTouched",
    defaultValues: EMPTY_DOC_FORM,
  });

  useEffect(() => {
    if (!open) return;
    if (editing) {
      reset({
        code: editing.code,
        title: editing.title,
        fileUrl: editing.fileUrl,
        fileSizeLabel: editing.fileSizeLabel ?? "",
        displayOrder: String(editing.displayOrder),
      });
    } else {
      reset(EMPTY_DOC_FORM);
    }
  }, [open, editing, reset]);

  async function handleFormSubmit(values: DisclosureDocOutput) {
    const ok = await onSubmit(
      {
        code: values.code,
        title: values.title,
        fileUrl: values.fileUrl,
        fileSizeLabel: values.fileSizeLabel ?? "",
        displayOrder: String(values.displayOrder),
      },
      editing?.id,
    );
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
          <DialogTitle>
            {editing
              ? `Edit Document — ${editing.code}`
              : "Add Disclosure Document"}
          </DialogTitle>
          <DialogDescription>
            Upload statutory PDF certificates required under Mandatory Public
            Disclosure (Appendix IX).
          </DialogDescription>
        </DialogHeader>

        <form
          id="disclosure-doc-form"
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4 py-1"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="code"
              label="Document Code"
              placeholder="e.g. B1, B2, C1"
              required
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

          <FormInput
            control={control}
            name="title"
            label="Document Title"
            placeholder="e.g. Copy of Affiliation / Upgradation Letter"
            required
            disabled={saving}
          />

          <FormMediaUpload
            control={control}
            name="fileUrl"
            label="PDF Document"
            purpose="disclosure"
            kind="pdf"
            required
            disabled={saving}
          />

          <FormInput
            control={control}
            name="fileSizeLabel"
            label="File Size / Note (Optional)"
            placeholder="e.g. PDF · 1.2 MB"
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
          <Button type="submit" form="disclosure-doc-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {editing ? "Save Changes" : "Add Document"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
