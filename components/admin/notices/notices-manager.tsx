"use client";

import { useState } from "react";
import { Bell, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  TableSkeleton,
} from "@/components/admin/shared";
import { NoticeFormDialog } from "./notice-form-dialog";
import { NoticesTable } from "./notices-table";
import { useNotices } from "./use-notices";
import type { NoticeItem } from "./types";

export function NoticesManager() {
  const {
    notices,
    loading,
    saving,
    deletingId,
    togglingId,
    saveNotice,
    togglePublish,
    deleteNotice,
  } = useNotices();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<NoticeItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NoticeItem | null>(null);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(notice: NoticeItem) {
    setEditing(notice);
    setDialogOpen(true);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const ok = await deleteNotice(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Notices"
        title="Notice Board"
        description="Publish, schedule, or archive official circulars shown on your public homepage."
        count={!loading ? notices.length : undefined}
        actions={
          <Button onClick={openCreate}>
            <Plus className="size-3.5" />
            New Notice
          </Button>
        }
      />

      {loading ? (
        <TableSkeleton rows={5} columns={5} />
      ) : notices.length === 0 ? (
        <EmptyState
          icon={<Bell />}
          title="No notices published yet"
          description="Create your first notice or circular to keep parents and students informed."
          action={
            <Button onClick={openCreate}>
              <Plus className="size-3.5" />
              Create First Notice
            </Button>
          }
        />
      ) : (
        <NoticesTable
          notices={notices}
          togglingId={togglingId}
          onEdit={openEdit}
          onTogglePublish={togglePublish}
          onDeleteRequest={setDeleteTarget}
        />
      )}

      <NoticeFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        saving={saving}
        onSubmit={saveNotice}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Notice"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title ?? ""}"? This cannot be undone.`}
        confirmLabel="Delete Notice"
        loading={Boolean(deletingId)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}