"use client";

import { KeyRound, Shield, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/admin/shared";
import { ROLE_OPTIONS, type StaffRole, type StaffUserItem } from "./types";

interface UsersTableProps {
  users: StaffUserItem[];
  currentUserId: string;
  updatingRoleId: string | null;
  togglingId: string | null;
  onRoleChange: (user: StaffUserItem, nextRole: StaffRole) => void;
  onToggleActive: (user: StaffUserItem, nextActive: boolean) => void;
  onResetPasswordRequest: (user: StaffUserItem) => void;
  onDeleteRequest: (user: StaffUserItem) => void;
}

export function UsersTable({
  users,
  currentUserId,
  updatingRoleId,
  togglingId,
  onRoleChange,
  onToggleActive,
  onResetPasswordRequest,
  onDeleteRequest,
}: UsersTableProps) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">
      {/* Mobile Card List */}
      <div className="divide-y divide-border md:hidden">
        {users.map((user) => {
          const isSelf = user.id === currentUserId;
          const isRoleBusy = updatingRoleId === user.id;
          const isToggleBusy = togglingId === user.id;

          return (
            <div key={user.id} className="space-y-3 p-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Shield className="size-3.5 shrink-0 text-muted-foreground" />
                  <p className="break-words text-sm font-semibold text-foreground">
                    {user.name}
                  </p>
                  {isSelf && (
                    <Badge
                      variant="secondary"
                      className="rounded-full text-[10px] font-medium"
                    >
                      You
                    </Badge>
                  )}
                </div>
                <p className="break-all text-xs text-muted-foreground">
                  {user.email}
                </p>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor={`mobile-role-${user.id}`}
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Role
                </label>
                <Select
                  value={user.role}
                  disabled={isSelf || isRoleBusy}
                  onValueChange={(value) => {
                    if (value) onRoleChange(user, value as StaffRole);
                  }}
                  items={ROLE_OPTIONS}
                >
                  <SelectTrigger
                    id={`mobile-role-${user.id}`}
                    aria-label={`Role for ${user.name}`}
                    className="h-8 w-full text-xs"
                  >
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className="text-xs"
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-2.5">
                <div className="flex items-center gap-2.5">
                  <Switch
                    size="sm"
                    checked={user.isActive}
                    disabled={isSelf || isToggleBusy}
                    onCheckedChange={(checked) => onToggleActive(user, checked)}
                    aria-label={`Toggle active status for ${user.name}`}
                  />
                  <StatusBadge
                    variant={user.isActive ? "published" : "draft"}
                    label={user.isActive ? "Active" : "Inactive"}
                  />
                </div>

                <div className="inline-flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Reset password"
                    aria-label={`Reset password for ${user.name}`}
                    onClick={() => onResetPasswordRequest(user)}
                  >
                    <KeyRound className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Delete staff user"
                    aria-label={`Delete ${user.name}`}
                    disabled={isSelf}
                    className="text-error hover:bg-error-subtle hover:text-error disabled:opacity-40"
                    onClick={() => onDeleteRequest(user)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <Table>
          <TableHeader className="bg-surface-muted/70">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Staff Member
              </TableHead>
              <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Role
              </TableHead>
              <TableHead className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Status
              </TableHead>
              <TableHead className="whitespace-nowrap text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const isSelf = user.id === currentUserId;
              const isRoleBusy = updatingRoleId === user.id;
              const isToggleBusy = togglingId === user.id;

              return (
                <TableRow
                  key={user.id}
                  className="border-border hover:bg-surface-muted/40"
                >
                  <TableCell className="py-3">
                    <div className="flex items-center gap-2">
                      <Shield className="size-3.5 shrink-0 text-muted-foreground" />
                      <p className="font-medium text-foreground">{user.name}</p>
                      {isSelf && (
                        <Badge
                          variant="secondary"
                          className="rounded-full text-[10px] font-medium"
                        >
                          You
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </TableCell>

                  <TableCell className="py-3">
                    <Select
                      value={user.role}
                      disabled={isSelf || isRoleBusy}
                      onValueChange={(value) => {
                        if (value) onRoleChange(user, value as StaffRole);
                      }}
                      items={ROLE_OPTIONS}
                    >
                      <SelectTrigger
                        aria-label={`Role for ${user.name}`}
                        className="h-8 w-[148px] text-xs"
                      >
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLE_OPTIONS.map((opt) => (
                          <SelectItem
                            key={opt.value}
                            value={opt.value}
                            className="text-xs"
                          >
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>

                  <TableCell className="py-3">
                    <div className="flex items-center gap-2.5">
                      <Switch
                        size="sm"
                        checked={user.isActive}
                        disabled={isSelf || isToggleBusy}
                        onCheckedChange={(checked) =>
                          onToggleActive(user, checked)
                        }
                        aria-label={`Toggle active status for ${user.name}`}
                      />
                      <StatusBadge
                        variant={user.isActive ? "published" : "draft"}
                        label={user.isActive ? "Active" : "Inactive"}
                      />
                    </div>
                  </TableCell>

                  <TableCell className="py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        title="Reset password"
                        aria-label={`Reset password for ${user.name}`}
                        onClick={() => onResetPasswordRequest(user)}
                      >
                        <KeyRound className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        title="Delete staff user"
                        aria-label={`Delete ${user.name}`}
                        disabled={isSelf}
                        className="text-error hover:bg-error-subtle hover:text-error disabled:opacity-40"
                        onClick={() => onDeleteRequest(user)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
