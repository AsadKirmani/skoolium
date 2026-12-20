"use client";

import React, { useState } from "react";
import { KeyRound, Plus, Shield, Trash2, UserCheck, UserX } from "lucide-react";

export type StaffRole = "school_admin" | "cms_manager" | "crm_manager";

export interface StaffUserItem {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
}

interface UsersManagerProps {
  initialUsers: StaffUserItem[];
  currentUserId: string;
}

const ROLE_OPTIONS: { value: StaffRole; label: string }[] = [
  { value: "school_admin", label: "School Admin" },
  { value: "cms_manager", label: "CMS Manager" },
  { value: "crm_manager", label: "CRM Manager" },
];

export function UsersManager({
  initialUsers,
  currentUserId,
}: UsersManagerProps) {
  const [users, setUsers] = useState<StaffUserItem[]>(initialUsers);
  const [showCreate, setShowCreate] = useState(false);

  // Create form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("cms_manager");

  // Password reset state
  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function clearFeedback() {
    setError(null);
    setNotice(null);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    clearFeedback();
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create staff member");
        return;
      }

      const created: StaffUserItem = {
        ...data.user,
        createdAt: data.user.createdAt ?? new Date().toISOString(),
      };
      setUsers((prev) => [created, ...prev]);
      setName("");
      setEmail("");
      setPassword("");
      setRole("cms_manager");
      setShowCreate(false);
      setNotice("Staff member created.");
    } catch {
      setError("Network error while creating user");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePatch(
    id: string,
    payload: { role?: StaffRole; isActive?: boolean; password?: string },
    successMessage: string,
  ) {
    clearFeedback();
    setBusyId(id);

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...payload }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to update staff member");
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, ...data.user } : u)),
      );
      setNotice(successMessage);
    } catch {
      setError("Network error while updating user");
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetPassword(e: React.FormEvent, id: string) {
    e.preventDefault();
    if (newPassword.length < 10) {
      setError("Password must be at least 10 characters");
      return;
    }
    await handlePatch(id, { password: newPassword }, "Password updated.");
    setResetUserId(null);
    setNewPassword("");
  }

  async function handleDelete(user: StaffUserItem) {
    if (!window.confirm(`Delete staff account for ${user.name} (${user.email})?`)) {
      return;
    }

    clearFeedback();
    setBusyId(user.id);

    try {
      const res = await fetch(`/api/admin/users?id=${encodeURIComponent(user.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to delete user");
        return;
      }

      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setNotice("Staff member deleted.");
    } catch {
      setError("Network error while deleting user");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Staff Users
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage admins, CMS managers, and CRM managers for your institution.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            clearFeedback();
            setShowCreate((v) => !v);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
        >
          <Plus className="size-4" />
          {showCreate ? "Close Form" : "Add Staff"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2"
        >
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Priya Sharma"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@school.edu.in"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Temporary Password (min 10 chars)
            </label>
            <input
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create Staff User"}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Staff Member</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                const isBusy = busyId === user.id;

                return (
                  <React.Fragment key={user.id}>
                    <tr className="hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 font-medium text-foreground">
                          <Shield className="size-4 text-muted-foreground" />
                          <span>{user.name}</span>
                          {isSelf && (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                              You
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {user.email}
                        </p>
                      </td>

                      <td className="px-4 py-3">
                        <select
                          aria-label={`Role for ${user.name}`}
                          value={user.role}
                          disabled={isSelf || isBusy}
                          onChange={(e) =>
                            handlePatch(
                              user.id,
                              { role: e.target.value as StaffRole },
                              "Staff role updated.",
                            )
                          }
                          className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs font-medium disabled:opacity-60"
                        >
                          {ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            user.isActive
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              clearFeedback();
                              setResetUserId(
                                resetUserId === user.id ? null : user.id,
                              );
                              setNewPassword("");
                            }}
                            title="Reset password"
                            className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
                          >
                            <KeyRound className="size-4" />
                          </button>

                          <button
                            type="button"
                            disabled={isSelf || isBusy}
                            onClick={() =>
                              handlePatch(
                                user.id,
                                { isActive: !user.isActive },
                                user.isActive
                                  ? "User deactivated."
                                  : "User activated.",
                              )
                            }
                            title={
                              user.isActive ? "Deactivate user" : "Activate user"
                            }
                            className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                          >
                            {user.isActive ? (
                              <UserX className="size-4" />
                            ) : (
                              <UserCheck className="size-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isSelf || isBusy}
                            onClick={() => handleDelete(user)}
                            title="Delete user"
                            className="rounded-lg border border-border p-1.5 text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {resetUserId === user.id && (
                      <tr className="bg-muted/30">
                        <td colSpan={4} className="px-4 py-3">
                          <form
                            onSubmit={(e) => handleResetPassword(e, user.id)}
                            className="flex flex-wrap items-center gap-2"
                          >
                            <input
                              type="password"
                              required
                              minLength={10}
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="New password (min 10 characters)"
                              className="min-w-60 flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-ring"
                            />
                            <button
                              type="submit"
                              disabled={isBusy}
                              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
                            >
                              Save Password
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetUserId(null);
                                setNewPassword("");
                              }}
                              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                            >
                              Cancel
                            </button>
                          </form>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}

              {users.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-sm text-muted-foreground"
                  >
                    No staff users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}