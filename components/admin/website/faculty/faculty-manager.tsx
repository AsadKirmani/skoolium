"use client";

import { useState } from "react";
import { Users, } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminPage,
  ConfirmDialog,
  EmptyState,
} from "@/components/admin/shared";
import { FacultyFormSheet } from "./faculty-form-sheet";
import { FacultyGrid } from "./faculty-grid";
import { useFaculty } from "./use-faculty";
import type { FacultyItem } from "./types";

interface FacultyManagerProps {
  initialItems: FacultyItem[];
}

export function FacultyManager({
  initialItems,
}: FacultyManagerProps) {
  const {
    items,
    saving,
    togglingId,
    deletingId,
    saveFaculty,
    togglePublish,
    deleteFaculty,
  } = useFaculty(initialItems);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<FacultyItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FacultyItem | null>(null);

  function openCreate() {
    setEditing(null);
    setSheetOpen(true);
  }

  function openEdit(item: FacultyItem) {
    setEditing(item);
    setSheetOpen(true);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const ok = await deleteFaculty(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  }

  return (
    <AdminPage
        title="Faculty Directory"
        description="Manage teachers, departments, qualifications, and public staff profiles."
        count={items.length}
        actions={
          <Button onClick={openCreate}>
            Add Faculty Member
          </Button>
        }
      >

      {items.length === 0 ? (
        <EmptyState
          icon={<Users />}
          title="No faculty members added yet"
          description="Add teachers and academic staff to build trust with parents exploring your institution."
          action={
            <Button onClick={openCreate}>
              Add First Faculty Member
            </Button>
          }
        />
      ) : (
        <FacultyGrid
          items={items}
          togglingId={togglingId}
          onEdit={openEdit}
          onTogglePublish={togglePublish}
          onDeleteRequest={setDeleteTarget}
        />
      )}

      <FacultyFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        editing={editing}
        saving={saving}
        onSubmit={saveFaculty}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Faculty Member"
        description={`Remove "${deleteTarget?.name ?? ""}" from the faculty directory? This cannot be undone.`}
        confirmLabel="Delete"
        loading={Boolean(deletingId)}
        onConfirm={confirmDelete}
      />
    </AdminPage>
  );
}