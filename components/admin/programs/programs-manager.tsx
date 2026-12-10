"use client";

import { useState } from "react";
import { BookOpen, Plus } from "lucide-react";
import type { SchoolType } from "@/types/school";
import { Button } from "@/components/ui/button";
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
} from "@/components/admin/shared";
import { ProgramFormSheet } from "./program-form-sheet";
import { ProgramsGrid } from "./programs-grid";
import { usePrograms } from "./use-programs";
import { PROGRAM_TYPE_COPY, type ProgramItem } from "./types";

interface ProgramsManagerProps {
  schoolType: SchoolType;
  initialItems: ProgramItem[];
  canManage: boolean;
}

export function ProgramsManager({
  schoolType,
  initialItems,
  canManage,
}: ProgramsManagerProps) {
  const copy = PROGRAM_TYPE_COPY[schoolType];
  const {
    items,
    saving,
    deletingId,
    togglingId,
    saveProgram,
    togglePublish,
    deleteProgram,
  } = usePrograms(initialItems);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<ProgramItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProgramItem | null>(null);

  function openCreate() {
    setEditing(null);
    setSheetOpen(true);
  }

  function openEdit(item: ProgramItem) {
    setEditing(item);
    setSheetOpen(true);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const ok = await deleteProgram(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.pageTitle}
        description={copy.pageDescription}
        count={items.length}
        actions={
          <Button onClick={openCreate}>
            <Plus className="size-3.5" />
            {copy.ctaLabel}
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={<BookOpen />}
          title={copy.emptyTitle}
          description={copy.emptyDescription}
          action={
            <Button onClick={openCreate}>
              <Plus className="size-3.5" />
              {copy.ctaLabel}
            </Button>
          }
        />
      ) : (
        <ProgramsGrid
          items={items}
          canManage={canManage}
          togglingId={togglingId}
          onEdit={openEdit}
          onTogglePublish={togglePublish}
          onDeleteRequest={setDeleteTarget}
        />
      )}

      <ProgramFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        schoolType={schoolType}
        editing={editing}
        saving={saving}
        onSubmit={saveProgram}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Entry"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title ?? ""}"? This cannot be undone.`}
        confirmLabel="Delete"
        loading={Boolean(deletingId)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}