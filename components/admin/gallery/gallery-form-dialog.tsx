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
import { DatePicker, FormField, MediaUpload } from "@/components/admin/shared";
import {
  createEmptyGalleryForm,
  GALLERY_CATEGORIES,
  type GalleryFormValues,
} from "./types";

interface GalleryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving: boolean;
  onSubmit: (values: GalleryFormValues) => Promise<boolean>;
}

export function GalleryFormDialog({
  open,
  onOpenChange,
  saving,
  onSubmit,
}: GalleryFormDialogProps) {
  const [form, setForm] = useState<GalleryFormValues>(createEmptyGalleryForm);

  useEffect(() => {
    if (open) {
      setForm(createEmptyGalleryForm());
    }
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
          <DialogTitle>Add Gallery Photo</DialogTitle>
          <DialogDescription>
            Upload a campus or event photo. New photos start as drafts until you
            publish them.
          </DialogDescription>
        </DialogHeader>

        <form
          id="gallery-form"
          onSubmit={handleSubmit}
          className="space-y-4 py-1"
        >
          <FormField label="Photo Title" htmlFor="gallery-title" required>
            <Input
              id="gallery-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Annual Sports Day 2026"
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
                  {GALLERY_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Event Date" htmlFor="gallery-date">
              <DatePicker
                id="gallery-date"
                allowClear
                placeholder="Optional date"
                value={form.eventDate}
                onChange={(eventDate) => setForm({ ...form, eventDate })}
              />
            </FormField>
          </div>

          <FormField label="Photo" required>
            <MediaUpload
              purpose="gallery"
              kind="image"
              value={form.imageUrl}
              onChange={(imageUrl) =>
                setForm((prev) => ({ ...prev, imageUrl }))
              }
            />
          </FormField>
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
            form="gallery-form"
            disabled={saving || !form.imageUrl}
          >
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save Photo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}