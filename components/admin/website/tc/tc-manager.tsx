"use client";

import { useMemo, useState } from "react";
import { Award, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ConfirmDialog,
  EmptyState,
  AdminPage,
  TableSkeleton,
} from "@/components/admin/shared";
import { TcFormSheet } from "./tc-form-sheet";
import { TcTable } from "./tc-table";
import { useTcRecords } from "./use-tc";
import type { TcFormValues, TcRecord, TcStatusFilter } from "./types";

export function TcManager() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TcStatusFilter>("all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TcRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TcRecord | null>(null);

  const {
    records,
    hasMore,
    loading,
    loadingMore,
    saving,
    togglingId,
    openingFileId,
    deletingId,
    loadMore,
    createRecord,
    updateRecord,
    toggleVerified,
    openTcPdf,
    deleteRecord,
  } = useTcRecords({ query, statusFilter });

  const hasActiveFilters = query.trim() !== "" || statusFilter !== "all";

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter === "verified" && !r.isVerified) return false;
      if (statusFilter === "unverified" && r.isVerified) return false;
      if (!q) return true;
      return (
        r.tcNumber.toLowerCase().includes(q) ||
        r.admissionNo.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.fatherName.toLowerCase().includes(q)
      );
    });
  }, [records, query, statusFilter]);

  function openCreate() {
    setEditingRecord(null);
    setSheetOpen(true);
  }

  function openEdit(record: TcRecord) {
    setEditingRecord(record);
    setSheetOpen(true);
  }

  async function handleSave(
    values: TcFormValues,
    editingId?: string,
  ): Promise<boolean> {
    if (editingId) {
      return updateRecord(editingId, values);
    }
    return createRecord(values);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const ok = await deleteRecord(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  }

  return (
    <AdminPage
      title="Transfer Certificates"
      description="Manage and verify issued Transfer Certificates for public online verification."
      count={!loading ? records.length : undefined}
      actions={<Button onClick={openCreate}>Add TC Record</Button>}
    >
      {!loading && (records.length > 0 || hasActiveFilters) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full min-w-0 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search TC no., admission no., student..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { value: "all", label: "All" },
                { value: "verified", label: "Verified" },
                { value: "unverified", label: "Unverified" },
              ] as const
            ).map((tab) => (
              <Button
                key={tab.value}
                type="button"
                size="sm"
                className="flex-1 sm:flex-initial"
                variant={statusFilter === tab.value ? "default" : "outline"}
                onClick={() => setStatusFilter(tab.value)}
              >
                {tab.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={5} columns={5} />
      ) : records.length === 0 && !hasActiveFilters ? (
        <EmptyState
          icon={<Award />}
          title="No Transfer Certificates added yet"
          description="Issue and verify student TC records so parents and institutions can validate them online."
          action={<Button onClick={openCreate}>Add First TC Record</Button>}
        />
      ) : filteredRecords.length === 0 ? (
        <EmptyState
          icon={<Search />}
          title="No matching records"
          description="Try a different TC number, admission number, or clear the status filter."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setStatusFilter("all");
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <TcTable
            records={filteredRecords}
            togglingId={togglingId}
            openingFileId={openingFileId}
            onEdit={openEdit}
            onToggleVerified={toggleVerified}
            onOpenPdf={openTcPdf}
            onDeleteRequest={setDeleteTarget}
          />

          {hasMore && (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingMore}
                onClick={() => void loadMore()}
                className="gap-2"
              >
                {loadingMore && <Loader2 className="size-3.5 animate-spin" />}
                <span>
                  {loadingMore ? "Loading more..." : "Load More TC Records"}
                </span>
              </Button>
            </div>
          )}
        </div>
      )}

      <TcFormSheet
        open={sheetOpen}
        onOpenChange={(next) => {
          setSheetOpen(next);
          if (!next) setEditingRecord(null);
        }}
        editing={editingRecord}
        saving={saving}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete TC Record"
        description={`Permanently delete certificate "${deleteTarget?.tcNumber ?? ""}" for ${deleteTarget?.studentName ?? ""}? This cannot be undone.`}
        confirmLabel="Delete"
        loading={Boolean(deletingId)}
        onConfirm={confirmDelete}
      />
    </AdminPage>
  );
}
