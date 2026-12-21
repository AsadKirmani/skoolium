"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { AchievementFormValues, AchievementItem } from "./types";

function sortAchievements(list: AchievementItem[]): AchievementItem[] {
  return [...list].sort((a, b) => a.displayOrder - b.displayOrder);
}

export function useAchievements(initialItems: AchievementItem[]) {
  const [items, setItems] = useState<AchievementItem[]>(initialItems);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function addAchievement(
    values: AchievementFormValues,
  ): Promise<boolean> {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/achievements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupLabel: values.groupLabel.trim(),
          session: values.session.trim(),
          studentName: values.studentName.trim(),
          scoreOrTitle: values.scoreOrTitle.trim(),
          rankBadge: values.rankBadge.trim() || null,
          imageUrl: values.imageUrl.trim() || null,
          displayOrder: Math.max(0, Number(values.displayOrder) || 0),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to add achievement");
      }

      if (data?.achievement) {
        setItems((prev) => sortAchievements([data.achievement, ...prev]));
      }
      toast.success("Achievement added");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to add achievement",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function deleteAchievement(id: string): Promise<boolean> {
    setDeletingId(id);
    try {
      const res = await fetch(
        `/api/admin/achievements?id=${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete achievement");
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast.success("Achievement removed");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete achievement",
      );
      return false;
    } finally {
      setDeletingId(null);
    }
  }

  return {
    items,
    saving,
    deletingId,
    addAchievement,
    deleteAchievement,
  };
}