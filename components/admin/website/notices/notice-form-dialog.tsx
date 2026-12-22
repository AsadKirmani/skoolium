"use client";

import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2 } from "lucide-react";
import { createNoticeSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  FormDatePicker,
  FormInput,
  FormSelect,
} from "@/components/admin/shared";
import {
  createEmptyNoticeForm,
  NOTICE_CATEGORIES,
  type NoticeFormValues,
  type NoticeItem,
} from "./types";

const NOTICE_CATEGORY_OPTIONS = NOTICE_CATEGORIES.map((category) => ({
  value: category,
  label: category,
}));

type NoticeSchemaInput = z.input<typeof createNoticeSchema>;
type NoticeSchemaOutput = z.output<typeof createNoticeSchema>;

interface NoticeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: NoticeItem | null;
  saving: boolean;
  onSubmit: (values: NoticeFormValues, editingId?: string) => Promise<boolean>;
}

export function NoticeFormDialog({
  open,
  onOpenChange,
  editing,
  saving,
  onSubmit,
}: NoticeFormDialogProps) {
  const { control, handleSubmit, reset } = useForm<
    NoticeSchemaInput,
    unknown,
    NoticeSchemaOutput
  >({
    resolver: zodResolver(createNoticeSchema),
    mode: "onTouched",
    defaultValues: createEmptyNoticeForm(),
  });

  const isPublished = useWatch({ control, name: "isPublished" });

  useEffect(() => {
    if (!open) return;
    if (editing) {
      reset({
        title: editing.title,
        category: editing.category,
        noticeDate: editing.noticeDate,
        attachmentUrl: editing.attachmentUrl ?? "",
        isPublished: editing.isPublished,
      });
    } else {
      reset(createEmptyNoticeForm());
    }
  }, [open, editing, reset]);

  async function handleFormSubmit(values: NoticeSchemaOutput) {
    const ok = await onSubmit(
      {
        title: values.title,
        category: values.category,
        noticeDate: values.noticeDate,
        attachmentUrl: values.attachmentUrl ?? "",
        isPublished: values.isPublished,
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
            {editing ? "Edit Notice" : "Publish Notice"}
          </DialogTitle>
          <DialogDescription>
            Circulars and announcements appear on the public notice board when
            published.
          </DialogDescription>
        </DialogHeader>

        <form
          id="notice-form"
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4 py-1"
        >
          <FormInput
            control={control}
            name="title"
            label="Notice Title"
            placeholder="Half-Yearly Examination Schedule 2026"
            required
            disabled={saving}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormSelect
              control={control}
              name="category"
              label="Category"
              options={NOTICE_CATEGORY_OPTIONS}
              placeholder="Select category"
              required
              disabled={saving}
              triggerClassName="h-9"
            />

            <FormDatePicker
              control={control}
              name="noticeDate"
              label="Notice Date"
              placeholder="Pick notice date"
              required
              disabled={saving}
            />
          </div>

          <FormInput
            control={control}
            name="attachmentUrl"
            label="Attachment Link"
            hint="Optional https:// PDF or /path circular URL"
            placeholder="https://... or /docs/circular.pdf"
            disabled={saving}
          />

          <Controller
            control={control}
            name="isPublished"
            render={({ field }) => (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-foreground">
                    Publish immediately
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Visible on your public homepage notice board right away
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

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form="notice-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {editing
              ? "Save Changes"
              : isPublished
                ? "Publish Notice"
                : "Save Draft"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
