"use client";

import { useState } from "react";
import { FiEye, FiEyeOff, FiLoader } from "react-icons/fi";
import type { ProvisioningStatus, SchoolRow } from "./types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface TenantDbModalProps {
  school: SchoolRow;
  onClose: () => void;
  onSaveDatabase: (
    schoolId: string,
    input: {
      tenantDatabaseUrl?: string;
      provisioningStatus?: ProvisioningStatus;
    },
  ) => Promise<{ ok: boolean; error?: string; school?: SchoolRow }>;
}

export function TenantDbModal({
  school,
  onClose,
  onSaveDatabase,
}: TenantDbModalProps) {
  const [dbUrl, setDbUrl] = useState("");
  const [showUrl, setShowUrl] = useState(false);
  const [status, setStatus] = useState<ProvisioningStatus>(
    school.provisioningStatus === "pending" ? "active" : school.provisioningStatus,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setError(null);

    const res = await onSaveDatabase(school.id, {
      tenantDatabaseUrl: dbUrl.trim() || undefined,
      provisioningStatus: status,
    });

    setSaving(false);

    if (!res.ok) {
      setError(res.error || "Failed to update tenant database");
      return;
    }

    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tenant Database — {school.name}</DialogTitle>
          <DialogDescription>
            Attach or rotate the isolated PostgreSQL database URL for{" "}
            <span className="font-mono">{school.tenantKey}</span>.
          </DialogDescription>
        </DialogHeader>

        <form
          id="tenant-db-form"
          onSubmit={handleSubmit}
          className="space-y-4 py-1"
        >
          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {error}
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="tenant-db-url">
              Tenant Database URL{" "}
              {school.provisioningStatus === "pending" ? "*" : "(Optional)"}
            </Label>
            <div className="relative">
              <Input
                id="tenant-db-url"
                type={showUrl ? "text" : "password"}
                autoComplete="off"
                required={school.provisioningStatus === "pending"}
                value={dbUrl}
                onChange={(e) => setDbUrl(e.target.value)}
                placeholder="postgresql://user:pass@host:5432/school_db"
                className="pr-9 font-mono text-xs"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowUrl((prev) => !prev)}
                aria-label={showUrl ? "Hide URL" : "Show URL"}
                className="absolute inset-y-0 right-0 h-full w-9 text-muted-foreground hover:text-foreground"
              >
                {showUrl ? (
                  <FiEyeOff className="h-4 w-4" />
                ) : (
                  <FiEye className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {school.provisioningStatus === "pending"
                ? "Paste a Prisma-initialized Postgres URL. Default CRM stages will be seeded automatically."
                : "Leave blank to keep the existing encrypted DB connection and only change status."}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tenant-provisioning-status">
              Provisioning Status
            </Label>
            <Select
              value={status}
              onValueChange={(val) => setStatus(val as ProvisioningStatus)}
            >
              <SelectTrigger id="tenant-provisioning-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active (Live &amp; Accessible)</SelectItem>
                <SelectItem value="pending">Pending (Setup Incomplete)</SelectItem>
                <SelectItem value="suspended">Suspended (Blocked)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" form="tenant-db-form" disabled={saving}>
            {saving && <FiLoader className="size-3.5 animate-spin" />}
            {saving ? "Saving..." : "Save Database Config"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}