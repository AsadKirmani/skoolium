"use client";

import { useState } from "react";
import { Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CardGridSkeleton,
  ConfirmDialog,
  EmptyState,
  AdminPage,
} from "@/components/admin/shared";
import { GalleryFormDialog } from "./gallery-form-dialog";
import { GalleryGrid } from "./gallery-grid";
import { useGallery } from "./use-gallery";
import type { GalleryFormValues, GalleryItem } from "./types";
import Image from "next/image";

export function GalleryManager() {
  const {
    items,
    loading,
    saving,
    togglingId,
    deletingId,
    createItem,
    updateItem,
    togglePublish,
    deleteItem,
  } = useGallery();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [previewItem, setPreviewItem] = useState<GalleryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);

  function openCreate() {
    setEditingItem(null);
    setDialogOpen(true);
  }

  function openEdit(item: GalleryItem) {
    setEditingItem(item);
    setDialogOpen(true);
  }

  async function handleFormSubmit(values: GalleryFormValues): Promise<boolean> {
    if (editingItem) {
      return updateItem(editingItem.id, values);
    }
    return createItem(values);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const ok = await deleteItem(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  }

  return (
    <AdminPage
      title="Photo Gallery"
      description="Upload and publish campus, sports, and event photos displayed on your public website."
      count={!loading ? items.length : undefined}
      actions={<Button onClick={openCreate}>Add Photo</Button>}
    >
      {loading ? (
        <CardGridSkeleton
          count={8}
          columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Images />}
          title="No gallery photos yet"
          description="Upload campus, event, or classroom photos to showcase school life on your website."
          action={<Button onClick={openCreate}>Upload First Photo</Button>}
        />
      ) : (
        <GalleryGrid
          items={items}
          togglingId={togglingId}
          onPreview={setPreviewItem}
          onEdit={openEdit}
          onTogglePublish={togglePublish}
          onDeleteRequest={setDeleteTarget}
        />
      )}

      <GalleryFormDialog
        open={dialogOpen}
        onOpenChange={(next) => {
          setDialogOpen(next);
          if (!next) setEditingItem(null);
        }}
        editingItem={editingItem}
        saving={saving}
        onSubmit={handleFormSubmit}
      />

      <Dialog
        open={Boolean(previewItem)}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{previewItem?.title ?? "Photo Preview"}</DialogTitle>
            {previewItem && (
              <DialogDescription>
                {previewItem.category}
                {previewItem.eventDate ? ` • ${previewItem.eventDate}` : ""}
              </DialogDescription>
            )}
          </DialogHeader>
          {previewItem && (
            <div className="relative h-[60vh] w-full overflow-hidden rounded-lg border border-border bg-surface-muted">
              <Image
                src={previewItem.imageUrl}
                alt={previewItem.title}
                fill
                sizes="(max-width: 1024px) 95vw, 900px"
                className="object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Photo"
        description={`Remove "${deleteTarget?.title ?? ""}" from the gallery? This cannot be undone.`}
        confirmLabel="Delete Photo"
        loading={Boolean(deletingId)}
        onConfirm={confirmDelete}
      />
    </AdminPage>
  );
}
