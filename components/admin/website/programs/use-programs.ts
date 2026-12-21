"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { ProgramFormValues, ProgramItem } from "./types";

function sortPrograms(list: ProgramItem[]): ProgramItem[] {
  return [...list].sort((a, b) => a.displayOrder - b.displayOrder);
}

export function usePrograms(initialItems: ProgramItem[]) {
  const [items, setItems] = useState<ProgramItem[]>(initialItems);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  async function saveProgram(
    values: ProgramFormValues,
    editingId?: string,
  ): Promise<boolean> {
    setSaving(true);
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        category: values.category.trim(),
        title: values.title.trim(),
        eligibility: values.eligibility.trim() || null,
        durationOrAge: values.durationOrAge.trim() || null,
        feeSummary: values.feeSummary.trim() || null,
        intake: values.intake.trim() || null,
        description: values.description.trim() || null,
        syllabusUrl: values.syllabusUrl.trim() || null,
        displayOrder: Math.max(0, Number(values.displayOrder) || 0),
        isPublished: values.isPublished,
      };

      const res = await fetch("/api/admin/programs", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(
          data?.error ||
            (editingId ? "Failed to update item" : "Failed to create item"),
        );
      }

      if (editingId) {
        setItems((prev) =>
          sortPrograms(
            prev.map((item) =>
              item.id === editingId
                ? (data?.program ?? { ...item, ...payload })
                : item,
            ),
          ),
        );
        toast.success("Changes saved");
      } else if (data?.program) {
        setItems((prev) => sortPrograms([data.program, ...prev]));
        toast.success(
          values.isPublished ? "Published successfully" : "Saved as draft",
        );
      }

      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(item: ProgramItem, nextState: boolean) {
    setTogglingId(item.id);
    setItems((prev) =>
      prev.map((x) =>
        x.id === item.id ? { ...x, isPublished: nextState } : x,
      ),
    );

    try {
      const res = await fetch("/api/admin/programs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isPublished: nextState }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update status");
      }
      toast.success(nextState ? "Now visible on website" : "Moved to draft");
    } catch (err) {
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id ? { ...x, isPublished: item.isPublished } : x,
        ),
      );
      toast.error(
        err instanceof Error ? err.message : "Failed to update status",
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function deleteProgram(id: string): Promise<boolean> {
    setDeletingId(id);
    try {
      const res = await fetch(
        `/api/admin/programs?id=${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete item");
      }
      setItems((prev) => prev.filter((x) => x.id !== id));
      toast.success("Deleted successfully");
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete item");
      return false;
    } finally {
      setDeletingId(null);
    }
  }

  return {
    items,
    saving,
    deletingId,
    togglingId,
    saveProgram,
    togglePublish,
    deleteProgram,
  };
}