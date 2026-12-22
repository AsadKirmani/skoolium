"use client";

import { useEffect, useMemo } from "react";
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
  type GalleryItem,
} from "./types";

const galleryDialogSchema = createGalleryItemSchema.omit({
  isPublished: true,
});

type GallerySchemaInput = z.input<typeof galleryDialogSchema>;
type GallerySchemaOutput = z.output<typeof galleryDialogSchema>;

interface GalleryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem?: GalleryItem | null;
  saving: boolean;
  onSubmit: (values: GalleryFormValues) => Promise<boolean>;
}

function toFormValues(item?: GalleryItem | null): GalleryFormValues {
  if (!item) return createEmptyGalleryForm();
  return {
    title: item.title,
    category: item.category,
    eventDate: item.eventDate ?? "",
    imageUrl: item.imageUrl,
  };
}

export function GalleryFormDialog({
  open,
  onOpenChange,
  editingItem = null,
  saving,
  onSubmit,
}: GalleryFormDialogProps) {
  const isEditing = Boolean(editingItem);

  const categoryOptions = useMemo(() => {
    const base = GALLERY_CATEGORIES.map((category) => ({
      value: category,
      label: category,
    }));
    if (
      editingItem?.category &&
      !base.some((opt) => opt.value === editingItem.category)
    ) {
      return [
        { value: editingItem.category, label: editingItem.category },
        ...base,
      ];
    }
    return base;
  }, [editingItem]);

  const { control, handleSubmit, reset } = useForm<
    GallerySchemaInput,
    unknown,
    GallerySchemaOutput
  >({
    resolver: zodResolver(galleryDialogSchema),
    mode: "onTouched",
    defaultValues: toFormValues(editingItem),
  });

  useEffect(() => {
    if (open) {
      reset(toFormValues(editingItem));
    }
  }, [open, editingItem, reset]);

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
          <DialogTitle>
            {isEditing ? "Edit Gallery Photo" : "Add Gallery Photo"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the photo title, category, event date, or replace the image."
              : "Upload a campus or event photo. New photos start as drafts until you publish them."}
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
              options={categoryOptions}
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
            {isEditing ? "Save Changes" : "Save Photo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
