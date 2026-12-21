"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { GalleryFormValues, GalleryItem } from "./types";

export function useGallery() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadGallery = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/admin/gallery", { signal });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load gallery");
      }
      setItems(data?.items ?? []);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast.error(
        err instanceof Error ? err.message : "Failed to load gallery",
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadGallery(controller.signal);
    return () => controller.abort();
  }, [loadGallery]);

  async function createItem(values: GalleryFormValues): Promise<boolean> {
    if (!values.imageUrl.trim()) {
      toast.error("Please upload a photo before saving");
      return false;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: values.title.trim(),
          category: values.category,
          eventDate: values.eventDate,
          imageUrl: values.imageUrl.trim(),
        }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || "Failed to save photo");
      }

      toast.success("Photo added to gallery");
      await loadGallery();
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save photo");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(item: GalleryItem, nextState: boolean) {
    setTogglingId(item.id);
    setItems((prev) =>
      prev.map((x) =>
        x.id === item.id ? { ...x, isPublished: nextState } : x,
      ),
    );

    try {
      const res = await fetch("/api/admin/gallery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isPublished: nextState }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update photo status");
      }
      toast.success(nextState ? "Photo is now live" : "Photo moved to draft");
    } catch (err) {
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id ? { ...x, isPublished: item.isPublished } : x,
        ),
      );
      toast.error(
        err instanceof Error ? err.message : "Failed to update photo status",
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function deleteItem(id: string): Promise<boolean> {
    setDeletingId(id);
    try {
      const res = await fetch("/api/admin/gallery", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete photo");
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast.success("Photo removed from gallery");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete photo",
      );
      return false;
    } finally {
      setDeletingId(null);
    }
  }

  return {
    items,
    loading,
    saving,
    togglingId,
    deletingId,
    createItem,
    togglePublish,
    deleteItem,
  };
}