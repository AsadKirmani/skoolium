"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { CreateStaffValues, StaffRole, StaffUserItem } from "./types";

export function useUsers(initialUsers: StaffUserItem[]) {
  const [users, setUsers] = useState<StaffUserItem[]>(initialUsers);
  const [saving, setSaving] = useState(false);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function createUser(values: CreateStaffValues): Promise<boolean> {
    if (values.password.length < 10) {
      toast.error("Password must be at least 10 characters");
      return false;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim().toLowerCase(),
          password: values.password,
          role: values.role,
        }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error || "Failed to create staff member");
      }

      const created: StaffUserItem = {
        ...data.user,
        createdAt: data.user.createdAt ?? new Date().toISOString(),
      };
      setUsers((prev) => [created, ...prev]);
      toast.success("Staff member created");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create staff member",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function updateRole(user: StaffUserItem, nextRole: StaffRole) {
    setUpdatingRoleId(user.id);
    setUsers((prev) =>
      prev.map((item) =>
        item.id === user.id ? { ...item, role: nextRole } : item,
      ),
    );

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ id: user.id, role: nextRole }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update staff role");
      }
      setUsers((prev) =>
        prev.map((item) =>
          item.id === user.id ? { ...item, ...data.user } : item,
        ),
      );
      toast.success("Staff role updated");
    } catch (err) {
      setUsers((prev) =>
        prev.map((item) =>
          item.id === user.id ? { ...item, role: user.role } : item,
        ),
      );
      toast.error(
        err instanceof Error ? err.message : "Failed to update staff role",
      );
    } finally {
      setUpdatingRoleId(null);
    }
  }

  async function toggleActive(user: StaffUserItem, nextActive: boolean) {
    setTogglingId(user.id);
    setUsers((prev) =>
      prev.map((item) =>
        item.id === user.id ? { ...item, isActive: nextActive } : item,
      ),
    );

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ id: user.id, isActive: nextActive }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update account status");
      }
      setUsers((prev) =>
        prev.map((item) =>
          item.id === user.id ? { ...item, ...data.user } : item,
        ),
      );
      toast.success(nextActive ? "Staff user activated" : "Staff user deactivated");
    } catch (err) {
      setUsers((prev) =>
        prev.map((item) =>
          item.id === user.id ? { ...item, isActive: user.isActive } : item,
        ),
      );
      toast.error(
        err instanceof Error ? err.message : "Failed to update account status",
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function resetPassword(
    userId: string,
    password: string,
  ): Promise<boolean> {
    if (password.length < 10) {
      toast.error("Password must be at least 10 characters");
      return false;
    }

    setResettingId(userId);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ id: userId, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to reset password");
      }
      toast.success("Password updated");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to reset password",
      );
      return false;
    } finally {
      setResettingId(null);
    }
  }

  async function deleteUser(id: string): Promise<boolean> {
    setDeletingId(id);
    try {
      const res = await fetch(
        `/api/admin/users?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          credentials: "same-origin",
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete staff user");
      }
      setUsers((prev) => prev.filter((item) => item.id !== id));
      toast.success("Staff user deleted");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete staff user",
      );
      return false;
    } finally {
      setDeletingId(null);
    }
  }

  return {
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
  };
}