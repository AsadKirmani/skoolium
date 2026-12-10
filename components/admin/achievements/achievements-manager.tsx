"use client";

import { useMemo, useState } from "react";
import { Award, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
} from "@/components/admin/shared";
import { AchievementFormDialog } from "./achievement-form-dialog";
import { AchievementsGrid } from "./achievements-grid";
import { useAchievements } from "./use-achievements";
import type { AchievementItem } from "./types";

interface AchievementsManagerProps {
  initialItems: AchievementItem[];
  canDelete: boolean;
}

export function AchievementsManager({
  initialItems,
  canDelete,
}: AchievementsManagerProps) {
  const { items, saving, deletingId, addAchievement, deleteAchievement } =
    useAchievements(initialItems);

  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AchievementItem | null>(
    null,
  );

  const groups = useMemo(
    () => Array.from(new Set(items.map((i) => i.groupLabel))),
    [items],
  );

  const filtered = useMemo(() => {
    if (groupFilter === "all") return items;
    return items.filter((item) => item.groupLabel === groupFilter);
  }, [items, groupFilter]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    const ok = await deleteAchievement(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Achievements & Toppers"
        description="Highlight board toppers, sports winners, and student honours grouped by category and session."
        count={items.length}
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="size-3.5" />
            Add Achievement
          </Button>
        }
      />

      {groups.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={groupFilter === "all" ? "default" : "outline"}
            onClick={() => setGroupFilter("all")}
          >
            All ({items.length})
          </Button>
          {groups.map((grp) => (
            <Button
              key={grp}
              type="button"
              size="sm"
              variant={groupFilter === grp ? "default" : "outline"}
              onClick={() => setGroupFilter(grp)}
            >
              {grp}
            </Button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Award />}
          title="No achievements added yet"
          description="Showcase top scorers, Olympiad winners, and student recognitions on your public homepage."
          action={
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="size-3.5" />
              Add First Achievement
            </Button>
          }
        />
      ) : (
        <AchievementsGrid
          items={filtered}
          canDelete={canDelete}
          onDeleteRequest={setDeleteTarget}
        />
      )}

      <AchievementFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultGroup={groupFilter !== "all" ? groupFilter : ""}
        saving={saving}
        onSubmit={addAchievement}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Achievement"
        description={`Remove "${deleteTarget?.studentName ?? ""}" (${deleteTarget?.scoreOrTitle ?? ""})? This cannot be undone.`}
        confirmLabel="Delete"
        loading={Boolean(deletingId)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}