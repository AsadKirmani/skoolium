"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2 } from "lucide-react";
import { createTcSchema } from "@/lib/validators";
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
import { createEmptyTcForm, type TcFormValues, type TcRecord } from "./types";

type TcSchemaInput = z.input<typeof createTcSchema>;
type TcSchemaOutput = z.output<typeof createTcSchema>;

interface TcFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: TcRecord | null;
  saving: boolean;
  onSubmit: (values: TcFormValues, editingId?: string) => Promise<boolean>;
}

export function TcFormSheet({
  open,
  onOpenChange,
  editing = null,
  saving,
  onSubmit,
}: TcFormSheetProps) {
  const { control, handleSubmit, reset } = useForm<
    TcSchemaInput,
    unknown,
    TcSchemaOutput
  >({
    resolver: zodResolver(createTcSchema),
    mode: "onTouched",
    defaultValues: createEmptyTcForm(),
  });

  useEffect(() => {
    if (!open) return;
    if (editing) {
      reset({
        tcNumber: editing.tcNumber,
        admissionNo: editing.admissionNo,
        studentName: editing.studentName,
        fatherName: editing.fatherName,
        classLastStudied: editing.classLastStudied,
        issueDate: editing.issueDate,
        fileUrl: editing.fileUrl ?? "",
        isVerified: editing.isVerified,
      });
    } else {
      reset(createEmptyTcForm());
    }
  }, [open, editing, reset]);

  async function handleFormSubmit(values: TcSchemaOutput) {
    const ok = await onSubmit(
      {
        tcNumber: values.tcNumber,
        admissionNo: values.admissionNo,
        studentName: values.studentName,
        fatherName: values.fatherName,
        classLastStudied: values.classLastStudied,
        issueDate: values.issueDate,
        fileUrl: values.fileUrl ?? "",
        isVerified: values.isVerified,
      },
      editing?.id,
    );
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
          <SheetTitle>
            {editing
              ? `Edit TC — ${editing.tcNumber}`
              : "Issue Transfer Certificate"}
          </SheetTitle>
          <SheetDescription>
            Records added here can be verified online by parents and receiving
            schools using TC and Admission numbers.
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
              placeholder="e.g. TC/2026/014"
              required
              disabled={saving}
            />

            <FormInput
              control={control}
              name="admissionNo"
              label="Admission Number"
              placeholder="e.g. ADM-1024"
              required
              disabled={saving}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="studentName"
              label="Student Name"
              placeholder="Full name as on records"
              required
              disabled={saving}
            />

            <FormInput
              control={control}
              name="fatherName"
              label="Father's Name"
              placeholder="Father / Guardian name"
              required
              disabled={saving}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              control={control}
              name="classLastStudied"
              label="Class Last Studied"
              placeholder="e.g. Class X"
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
            label="Signed TC Copy (PDF)"
            hint="Optional scanned PDF stored privately for admin access"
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
                    Shows a Verified badge during public TC lookup
                  </p>
                </div>
                <Switch
                  checked={Boolean(field.value)}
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
            {editing ? "Save Changes" : "Add TC Record"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
