"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { GalleryFormValues, GalleryItem } from "./types";

async function fetchGalleryItems(signal?: AbortSignal): Promise<GalleryItem[]> {
  const res = await fetch("/api/admin/gallery", { signal });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || "Failed to load gallery");
  }
  return (data?.items as GalleryItem[]) ?? [];
}

export function useGallery() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetchGalleryItems(controller.signal)
      .then((nextItems) => {
        if (!controller.signal.aborted) {
          setItems(nextItems);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        toast.error(
          err instanceof Error ? err.message : "Failed to load gallery",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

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

      if (data?.id) {
        setItems((prev) => [data as GalleryItem, ...prev]);
      } else {
        setItems(await fetchGalleryItems());
      }

      toast.success("Photo added to gallery");
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save photo");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function updateItem(
    id: string,
    values: GalleryFormValues,
  ): Promise<boolean> {
    if (!values.imageUrl.trim()) {
      toast.error("Please upload a photo before saving");
      return false;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/gallery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          title: values.title.trim(),
          category: values.category,
          eventDate: values.eventDate,
          imageUrl: values.imageUrl.trim(),
        }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || "Failed to update photo");
      }

      if (data?.item) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === id ? (data.item as GalleryItem) : item,
          ),
        );
      } else {
        setItems(await fetchGalleryItems());
      }

      toast.success("Gallery photo updated");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update photo",
      );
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
    updateItem,
    togglePublish,
    deleteItem,
  };
}
