"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { FacultyFormValues, FacultyItem } from "./types";

function sortFaculty(list: FacultyItem[]): FacultyItem[] {
  return [...list].sort((a, b) => a.displayOrder - b.displayOrder);
}

export function useFaculty(initialItems: FacultyItem[]) {
  const [items, setItems] = useState<FacultyItem[]>(initialItems);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function saveFaculty(
    values: FacultyFormValues,
    editingId?: string,
  ): Promise<boolean> {
    setSaving(true);
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        name: values.name.trim(),
        designation: values.designation.trim(),
        department: values.department.trim() || null,
        qualification: values.qualification.trim() || null,
        experience: values.experience.trim() || null,
        photoUrl: values.photoUrl.trim() || null,
        bio: values.bio.trim() || null,
        displayOrder: Math.max(0, Number(values.displayOrder) || 0),
        isPublished: values.isPublished,
      };

      const res = await fetch("/api/admin/faculty", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(
          data?.error ||
            (editingId
              ? "Failed to update faculty member"
              : "Failed to add faculty member"),
        );
      }

      if (editingId) {
        setItems((prev) =>
          sortFaculty(
            prev.map((item) =>
              item.id === editingId
                ? (data?.member ?? { ...item, ...payload })
                : item,
            ),
          ),
        );
        toast.success("Faculty profile updated");
      } else if (data?.member) {
        setItems((prev) => sortFaculty([data.member, ...prev]));
        toast.success(
          values.isPublished
            ? "Faculty member published"
            : "Faculty member saved as draft",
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

  async function togglePublish(item: FacultyItem, nextState: boolean) {
    setTogglingId(item.id);
    setItems((prev) =>
      prev.map((x) =>
        x.id === item.id ? { ...x, isPublished: nextState } : x,
      ),
    );

    try {
      const res = await fetch("/api/admin/faculty", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isPublished: nextState }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update status");
      }
      toast.success(nextState ? "Profile is now live" : "Profile moved to draft");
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

  async function deleteFaculty(id: string): Promise<boolean> {
    setDeletingId(id);
    try {
      const res = await fetch(
        `/api/admin/faculty?id=${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete faculty member");
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast.success("Faculty member deleted");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete faculty member",
      );
      return false;
    } finally {
      setDeletingId(null);
    }
  }

  return {
    items,
    saving,
    togglingId,
    deletingId,
    saveFaculty,
    togglePublish,
    deleteFaculty,
  };
}