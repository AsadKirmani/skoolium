"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { NoticeFormValues, NoticeItem } from "./types";

async function fetchNotices(signal?: AbortSignal): Promise<NoticeItem[]> {
  const res = await fetch("/api/admin/notices", { signal });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || "Failed to load notices");
  }
  return (data?.notices as NoticeItem[]) ?? [];
}

export function useNotices() {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetchNotices(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) {
          setNotices(items);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        toast.error(
          err instanceof Error ? err.message : "Failed to load notices",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  async function saveNotice(
    values: NoticeFormValues,
    editingId?: string,
  ): Promise<boolean> {
    setSaving(true);
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        title: values.title.trim(),
        category: values.category,
        noticeDate: values.noticeDate,
        attachmentUrl: values.attachmentUrl.trim() || null,
        isPublished: values.isPublished,
      };

      const res = await fetch("/api/admin/notices", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(
          data?.error ||
            (editingId ? "Failed to update notice" : "Failed to create notice"),
        );
      }

      if (data?.id) {
        const saved = data as NoticeItem;
        setNotices((prev) =>
          editingId
            ? prev.map((item) => (item.id === editingId ? saved : item))
            : [saved, ...prev],
        );
      } else {
        setNotices(await fetchNotices());
      }

      toast.success(
        editingId
          ? "Notice updated"
          : values.isPublished
            ? "Notice published"
            : "Notice saved as draft",
      );
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save notice");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(notice: NoticeItem, nextState: boolean) {
    setTogglingId(notice.id);
    setNotices((prev) =>
      prev.map((item) =>
        item.id === notice.id ? { ...item, isPublished: nextState } : item,
      ),
    );

    try {
      const res = await fetch("/api/admin/notices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notice.id, isPublished: nextState }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update publish status");
      }
      toast.success(nextState ? "Notice is now live" : "Notice moved to draft");
    } catch (err) {
      setNotices((prev) =>
        prev.map((item) =>
          item.id === notice.id
            ? { ...item, isPublished: notice.isPublished }
            : item,
        ),
      );
      toast.error(
        err instanceof Error ? err.message : "Failed to update notice status",
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function deleteNotice(id: string): Promise<boolean> {
    setDeletingId(id);
    try {
      const res = await fetch("/api/admin/notices", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete notice");
      }
      setNotices((prev) => prev.filter((item) => item.id !== id));
      toast.success("Notice deleted");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete notice",
      );
      return false;
    } finally {
      setDeletingId(null);
    }
  }

  return {
    notices,
    loading,
    saving,
    deletingId,
    togglingId,
    saveNotice,
    togglePublish,
    deleteNotice,
  };
}
