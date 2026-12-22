"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2 } from "lucide-react";
import { createGalleryItemSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FormDatePicker,
  FormInput,
  FormMediaUpload,
  FormSelect,
} from "@/components/admin/shared";
import {
  createEmptyGalleryForm,
  GALLERY_CATEGORIES,
  type GalleryFormValues,
} from "./types";

const GALLERY_CATEGORY_OPTIONS = GALLERY_CATEGORIES.map((category) => ({
  value: category,
  label: category,
}));

const galleryDialogSchema = createGalleryItemSchema.omit({
  isPublished: true,
});

type GallerySchemaInput = z.input<typeof galleryDialogSchema>;
type GallerySchemaOutput = z.output<typeof galleryDialogSchema>;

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
  const { control, handleSubmit, reset } = useForm<
    GallerySchemaInput,
    unknown,
    GallerySchemaOutput
  >({
    resolver: zodResolver(galleryDialogSchema),
    mode: "onTouched",
    defaultValues: createEmptyGalleryForm(),
  });

  useEffect(() => {
    if (open) {
      reset(createEmptyGalleryForm());
    }
  }, [open, reset]);

  async function handleFormSubmit(values: GallerySchemaOutput) {
    const ok = await onSubmit({
      title: values.title,
      category: values.category,
      eventDate: values.eventDate ?? "",
      imageUrl: values.imageUrl,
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
          <DialogTitle>Add Gallery Photo</DialogTitle>
          <DialogDescription>
            Upload a campus or event photo. New photos start as drafts until you
            publish them.
          </DialogDescription>
        </DialogHeader>

        <form
          id="gallery-form"
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4 py-1"
        >
          <FormInput
            control={control}
            name="title"
            label="Photo Title"
            placeholder="Annual Sports Day 2026"
            required
            disabled={saving}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormSelect
              control={control}
              name="category"
              label="Category"
              options={GALLERY_CATEGORY_OPTIONS}
              placeholder="Select category"
              required
              disabled={saving}
              triggerClassName="h-9"
            />

            <FormDatePicker
              control={control}
              name="eventDate"
              label="Event Date"
              placeholder="Optional date"
              allowClear
              disabled={saving}
            />
          </div>

          <FormMediaUpload
            control={control}
            name="imageUrl"
            label="Photo"
            purpose="gallery"
            kind="image"
            required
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
          <Button type="submit" form="gallery-form" disabled={saving}>
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            Save Photo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}