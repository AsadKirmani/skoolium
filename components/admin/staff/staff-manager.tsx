"use client";

import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AdminPage,
  ConfirmDialog,
  EmptyState,
} from "@/components/admin/shared";
import { ResetPasswordSheet } from "./reset-password-sheet";
import { UserFormSheet } from "./staff-form-sheet";
import { UsersTable } from "./staff-table";
import { useUsers } from "./use-staff";
import type { StaffRole, StaffUserItem, UserStatusFilter } from "./types";

export type { StaffRole, StaffUserItem };

interface UsersManagerProps {
  initialUsers: StaffUserItem[];
  currentUserId: string;
}

export function UsersManager({
  initialUsers,
  currentUserId,
}: UsersManagerProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>("all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<StaffUserItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StaffUserItem | null>(null);

  const {
    users,
    saving,
    updatingRoleId,
    togglingId,
    resettingId,
    deletingId,
    createUser,
    updateRole,
    toggleActive,
    resetPassword,
    deleteUser,
  } = useUsers(initialUsers);

  const hasActiveFilters = query.trim() !== "" || statusFilter !== "all";

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === "active" && !u.isActive) return false;
      if (statusFilter === "inactive" && u.isActive) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    });
  }, [users, query, statusFilter]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    const ok = await deleteUser(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  }

  return (
    <AdminPage
      title="Staff Access"
      description="Manage school admins, website coordinators, and admissions officers."
      count={users.length}
      actions={<Button onClick={() => setSheetOpen(true)}>Add Staff</Button>}
    >
      {(users.length > 0 || hasActiveFilters) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full min-w-0 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="staff_search_filter"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or email..."
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { value: "all", label: "All" },
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" },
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

      {users.length === 0 && !hasActiveFilters ? (
        <EmptyState
          icon={<Users />}
          title="No staff users added yet"
          description="Create login accounts for school admins, website coordinators, and admissions officers."
          action={
            <Button onClick={() => setSheetOpen(true)}>
              Add First Staff Member
            </Button>
          }
        />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon={<Search />}
          title="No matching staff users"
          description="Try a different name, email address, or clear the status filter."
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
        <UsersTable
          users={filteredUsers}
          currentUserId={currentUserId}
          updatingRoleId={updatingRoleId}
          togglingId={togglingId}
          onRoleChange={updateRole}
          onToggleActive={toggleActive}
          onResetPasswordRequest={setResetTarget}
          onDeleteRequest={setDeleteTarget}
        />
      )}

      <UserFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        saving={saving}
        onSubmit={createUser}
      />

      <ResetPasswordSheet
        user={resetTarget}
        onOpenChange={(open) => {
          if (!open) setResetTarget(null);
        }}
        saving={Boolean(resettingId)}
        onSubmit={resetPassword}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Staff User"
        description={`Permanently delete staff account for "${deleteTarget?.name ?? ""}" (${deleteTarget?.email ?? ""})? This cannot be undone.`}
        confirmLabel="Delete"
        loading={Boolean(deletingId)}
        onConfirm={confirmDelete}
      />
    </AdminPage>
  );
}
