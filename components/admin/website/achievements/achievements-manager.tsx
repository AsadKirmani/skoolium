"use client";

import { useMemo, useState } from "react";
import { Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage,
  ConfirmDialog,
  EmptyState,
} from "@/components/admin/shared";
import { AchievementFormDialog } from "./achievement-form-dialog";
import { AchievementsGrid } from "./achievements-grid";
import { useAchievements } from "./use-achievements";
import type { AchievementFormValues, AchievementItem } from "./types";

interface AchievementsManagerProps {
  initialItems: AchievementItem[];
  canDelete: boolean;
}

export function AchievementsManager({
  initialItems,
  canDelete,
}: AchievementsManagerProps) {
  const {
    items,
    saving,
    togglingId,
    deletingId,
    addAchievement,
    updateAchievement,
    togglePublish,
    deleteAchievement,
  } = useAchievements(initialItems);

  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AchievementItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AchievementItem | null>(
    null,
  );

  const groups = useMemo(
    () => Array.from(new Set(items.map((i) => i.groupLabel))),
    [items],
  );

  const activeGroup =
    groupFilter !== "all" && groups.includes(groupFilter) ? groupFilter : "all";

  const filtered = useMemo(() => {
    if (activeGroup === "all") return items;
    return items.filter((item) => item.groupLabel === activeGroup);
  }, [items, activeGroup]);

  function openCreate() {
    setEditingItem(null);
    setDialogOpen(true);
  }

  function openEdit(item: AchievementItem) {
    setEditingItem(item);
    setDialogOpen(true);
  }

  async function handleFormSubmit(
    values: AchievementFormValues,
  ): Promise<boolean> {
    if (editingItem) {
      return updateAchievement(editingItem.id, values);
    }
    return addAchievement(values);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const ok = await deleteAchievement(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  }

  return (
    <AdminPage
      title="Results & Honours"
      description="Highlight board toppers, sports winners, and student honours grouped by category and session."
      count={items.length}
      actions={<Button onClick={openCreate}>Add Achievement</Button>}
    >
      {groups.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={activeGroup === "all" ? "default" : "outline"}
            onClick={() => setGroupFilter("all")}
          >
            All ({items.length})
          </Button>
          {groups.map((grp) => (
            <Button
              key={grp}
              type="button"
              size="sm"
              variant={activeGroup === grp ? "default" : "outline"}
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
          action={<Button onClick={openCreate}>Add First Achievement</Button>}
        />
      ) : (
        <AchievementsGrid
          items={filtered}
          togglingId={togglingId}
          canDelete={canDelete}
          onEdit={openEdit}
          onTogglePublish={togglePublish}
          onDeleteRequest={setDeleteTarget}
        />
      )}

      <AchievementFormDialog
        open={dialogOpen}
        onOpenChange={(next) => {
          setDialogOpen(next);
          if (!next) setEditingItem(null);
        }}
        editingItem={editingItem}
        defaultGroup={activeGroup !== "all" ? activeGroup : ""}
        saving={saving}
        onSubmit={handleFormSubmit}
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
    </AdminPage>
  );
}
