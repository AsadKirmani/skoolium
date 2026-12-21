"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  FormDatePicker,
  FormInput,
  FormMediaUpload,
} from "@/components/admin/shared";
import { createEmptyTcForm, type TcFormValues } from "./types";

const tcFormSchema = z.object({
  tcNumber: z
    .string()
    .trim()
    .min(2, "Enter TC number (e.g. TC/2026/001)")
    .max(50, "TC number is too long"),
  admissionNo: z
    .string()
    .trim()
    .min(1, "Enter admission number")
    .max(50, "Admission number is too long"),
  studentName: z
    .string()
    .trim()
    .min(2, "Enter student name (at least 2 characters)")
    .max(100, "Student name is too long"),
  fatherName: z
    .string()
    .trim()
    .min(2, "Enter father's name (at least 2 characters)")
    .max(100, "Father's name is too long"),
  classLastStudied: z
    .string()
    .trim()
    .min(1, "Enter class last studied")
    .max(50, "Class name is too long"),
  issueDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid issue date"),
  fileUrl: z.string().trim(),
  isVerified: z.boolean(),
});

type TcSchemaValues = z.infer<typeof tcFormSchema>;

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
  const { control, handleSubmit, reset } = useForm<TcSchemaValues>({
    resolver: zodResolver(tcFormSchema),
    mode: "onTouched",
    defaultValues: createEmptyTcForm(),
  });

  useEffect(() => {
    if (open) reset(createEmptyTcForm());
  }, [open, reset]);

  async function handleFormSubmit(values: TcSchemaValues) {
    const ok = await onSubmit(values);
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
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="tcNumber"
              label="TC Number"
              placeholder="TC/2026/001"
              required
              disabled={saving}
            />

            <FormInput
              control={control}
              name="admissionNo"
              label="Admission Number"
              placeholder="ADM-101"
              required
              disabled={saving}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="studentName"
              label="Student Name"
              placeholder="Riya Verma"
              required
              disabled={saving}
            />

            <FormInput
              control={control}
              name="fatherName"
              label="Father's Name"
              placeholder="Anil Verma"
              required
              disabled={saving}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="classLastStudied"
              label="Class Last Studied"
              placeholder="Class X"
              required
              disabled={saving}
            />

            <FormDatePicker
              control={control}
              name="issueDate"
              label="Issue Date"
              placeholder="Pick issue date"
              required
              disabled={saving}
            />
          </div>

          <FormMediaUpload
            control={control}
            name="fileUrl"
            label="Certificate PDF"
            hint="Optional scanned copy stored in private bucket"
            purpose="tc"
            kind="pdf"
            disabled={saving}
          />

          <Controller
            control={control}
            name="isVerified"
            render={({ field }) => (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-foreground">
                    Mark as Verified
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Allow this record to appear in public TC verification
                    lookups
                  </p>
                </div>
                <Switch
                  checked={field.value}
                  disabled={saving}
                  onCheckedChange={field.onChange}
                />
              </div>
            )}
          />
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
