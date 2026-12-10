"use client";

import { useState } from "react";
import { Images, Plus } from "lucide-react";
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
  PageHeader,
} from "@/components/admin/shared";
import { GalleryFormDialog } from "./gallery-form-dialog";
import { GalleryGrid } from "./gallery-grid";
import { useGallery } from "./use-gallery";
import type { GalleryItem } from "./types";

export function GalleryManager() {
  const {
    items,
    loading,
    saving,
    togglingId,
    deletingId,
    createItem,
    togglePublish,
    deleteItem,
  } = useGallery();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<GalleryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);

  async function confirmDelete() {
    if (!deleteTarget) return;
    const ok = await deleteItem(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Photo Gallery"
        description="Upload and publish campus, sports, and event photos displayed on your public website."
        count={!loading ? items.length : undefined}
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="size-3.5" />
            Add Photo
          </Button>
        }
      />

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
          action={
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="size-3.5" />
              Upload First Photo
            </Button>
          }
        />
      ) : (
        <GalleryGrid
          items={items}
          togglingId={togglingId}
          onPreview={setPreviewItem}
          onTogglePublish={togglePublish}
          onDeleteRequest={setDeleteTarget}
        />
      )}

      <GalleryFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        saving={saving}
        onSubmit={createItem}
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
            <div className="overflow-hidden rounded-lg border border-border bg-surface-muted">
              <img
                src={previewItem.imageUrl}
                alt={previewItem.title}
                className="mx-auto max-h-[65vh] w-full object-contain"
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
    </div>
  );
}