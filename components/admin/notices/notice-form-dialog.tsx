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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { DatePicker, FormField } from "@/components/admin/shared";
import {
  createEmptyNoticeForm,
  NOTICE_CATEGORIES,
  type NoticeFormValues,
  type NoticeItem,
} from "./types";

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
  const [form, setForm] = useState<NoticeFormValues>(createEmptyNoticeForm);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        title: editing.title,
        category: editing.category,
        noticeDate: editing.noticeDate,
        attachmentUrl: editing.attachmentUrl ?? "",
        isPublished: editing.isPublished,
      });
    } else {
      setForm(createEmptyNoticeForm());
    }
  }, [open, editing]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onSubmit(form, editing?.id);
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
          onSubmit={handleSubmit}
          className="space-y-4 py-1"
        >
          <FormField label="Notice Title" htmlFor="notice-title" required>
            <Input
              id="notice-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Half-Yearly Examination Schedule 2026"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Category" required>
              <Select
                value={form.category}
                onValueChange={(val) => {
                  if (val) setForm({ ...form, category: val });
                }}
              >
                <SelectTrigger className="h-9 w-full">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {NOTICE_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Notice Date" htmlFor="notice-date" required>
              <DatePicker
                id="notice-date"
                value={form.noticeDate}
                onChange={(noticeDate) => setForm({ ...form, noticeDate })}
              />
            </FormField>
          </div>

          <FormField
            label="Attachment Link"
            htmlFor="notice-attachment"
            hint="Optional PDF or external circular URL"
          >
            <Input
              id="notice-attachment"
              value={form.attachmentUrl}
              onChange={(e) =>
                setForm({ ...form, attachmentUrl: e.target.value })
              }
              placeholder="https://... or /docs/circular.pdf"
            />
          </FormField>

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
              checked={form.isPublished}
              onCheckedChange={(checked) =>
                setForm({ ...form, isPublished: checked })
              }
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
          <Button type="submit" form="notice-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {editing
              ? "Save Changes"
              : form.isPublished
                ? "Publish Notice"
                : "Save Draft"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}