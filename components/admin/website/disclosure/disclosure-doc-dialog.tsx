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
import { EMPTY_DOC_FORM, type DisclosureDocFormValues } from "./types";

const disclosureDocSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Enter document code (e.g. B.1)")
    .max(20, "Code is too long"),
  title: z
    .string()
    .trim()
    .min(2, "Enter document title")
    .max(120, "Document title is too long"),
  fileUrl: z.string().trim().min(1, "Upload a PDF document"),
  fileSizeLabel: z.string().trim().max(30, "Label is too long"),
  displayOrder: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^\d+$/.test(val),
      "Enter a valid non-negative number",
    ),
});

type DisclosureDocSchemaValues = z.infer<typeof disclosureDocSchema>;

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
  const { control, handleSubmit, reset } = useForm<DisclosureDocSchemaValues>({
    resolver: zodResolver(disclosureDocSchema),
    mode: "onTouched",
    defaultValues: EMPTY_DOC_FORM,
  });

  useEffect(() => {
    if (open) reset(EMPTY_DOC_FORM);
  }, [open, reset]);

  async function handleFormSubmit(values: DisclosureDocSchemaValues) {
    const ok = await onSubmit({
      ...EMPTY_DOC_FORM,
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
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4 py-1"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <FormInput
              control={control}
              name="code"
              label="Code"
              placeholder="e.g. B.1"
              required
              disabled={saving}
            />

            <FormInput
              control={control}
              name="title"
              label="Document Title"
              placeholder="e.g. Fire Safety NOC"
              required
              disabled={saving}
              fieldClassName="sm:col-span-2"
            />
          </div>

          <FormMediaUpload
            control={control}
            name="fileUrl"
            label="PDF Document"
            purpose="disclosure"
            kind="pdf"
            required
            disabled={saving}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="fileSizeLabel"
              label="File Size Label"
              hint="Optional label shown next to download link"
              placeholder="e.g. 1.2 MB"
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
            Add Document
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
