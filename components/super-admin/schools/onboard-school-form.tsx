"use client";

import { useState } from "react";
import { FiEye, FiEyeOff, FiLoader } from "react-icons/fi";
import type {
  DomainSyncResult,
  InstitutionType,
  OnboardSchoolInput,
} from "./types";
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

interface OnboardSchoolFormProps {
  onSubmit: (input: OnboardSchoolInput) => Promise<{
    ok: boolean;
    error?: string;
    domainSync?: DomainSyncResult | null;
    provisioningWarning?: string | null,
  }>;
  open: boolean;
  onSuccess: (
    domainSync?: DomainSyncResult | null,
    provisioningStatus?: string | null,
    provisioningWarning?: string | null,
  ) => void;
  onOpenChange: (open: boolean) => void;
}

const INITIAL_FORM: OnboardSchoolInput = {
  name: "",
  slug: "",
  customDomain: "",
  schoolType: "k12",
  adminName: "",
  adminEmail: "",
  adminPassword: "",
  tenantDatabaseUrl: "",
};

export function OnboardSchoolForm({
  onSubmit,
  onSuccess,
  onOpenChange,
  open,
}: OnboardSchoolFormProps) {
  const [form, setForm] = useState<OnboardSchoolInput>(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showDbUrl, setShowDbUrl] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setFormError(null);

    const result = await onSubmit(form);
    setSaving(false);

    if (!result.ok) {
      setFormError(result.error || "Failed to onboard school");
      return;
    }

    setForm(INITIAL_FORM);
    onOpenChange(false);
    onSuccess(result.domainSync, result.provisioningWarning);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Onboard New Institution</DialogTitle>
          <DialogDescription>
            Creates the tenant workspace, default CRM pipeline stages, and
            primary school admin account.
          </DialogDescription>
        </DialogHeader>

        <form
          id="onboard-school-form"
          onSubmit={handleSubmit}
          className="space-y-4 py-1"
        >
          {formError && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {formError}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="onboard-school-name">School Name *</Label>
              <Input
                id="onboard-school-name"
                required
                minLength={2}
                maxLength={120}
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. St. Xavier's Academy"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="onboard-school-slug">Subdomain Slug *</Label>
              <Input
                id="onboard-school-slug"
                required
                minLength={2}
                maxLength={50}
                value={form.slug}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    slug: e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, ""),
                  }))
                }
                placeholder="e.g. stxaviers"
                className="font-mono"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="onboard-school-type">Institution Type *</Label>
              <Select
                value={form.schoolType}
                onValueChange={(value) =>
                  setForm((prev) => ({
                    ...prev,
                    schoolType: value as InstitutionType,
                  }))
                }
              >
                <SelectTrigger id="onboard-school-type" className="w-full">
                  <SelectValue placeholder="Select institution type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="k12">K–12 School</SelectItem>
                  <SelectItem value="preschool">
                    Preschool / Playschool
                  </SelectItem>
                  <SelectItem value="college">
                    College / Higher Education
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="onboard-custom-domain">
                Custom Domain (Optional)
              </Label>
              <Input
                id="onboard-custom-domain"
                value={form.customDomain}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    customDomain: e.target.value,
                  }))
                }
                placeholder="e.g. stxavierslucknow.in"
                className="font-mono"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="onboard-admin-name">School Admin Name *</Label>
              <Input
                id="onboard-admin-name"
                required
                minLength={2}
                maxLength={100}
                value={form.adminName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, adminName: e.target.value }))
                }
                placeholder="e.g. Rajesh Verma"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="onboard-admin-email">School Admin Email *</Label>
              <Input
                id="onboard-admin-email"
                type="email"
                required
                value={form.adminEmail}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, adminEmail: e.target.value }))
                }
                placeholder="admin@stxaviers.in"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="onboard-admin-password">Initial Password *</Label>
            <div className="relative">
              <Input
                id="onboard-admin-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={10}
                maxLength={128}
                autoComplete="new-password"
                value={form.adminPassword}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    adminPassword: e.target.value,
                  }))
                }
                placeholder="Min 10 characters"
                className="pr-9"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 h-full w-9 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <FiEyeOff className="h-4 w-4" />
                ) : (
                  <FiEye className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="onboard-tenant-db">
              Tenant Database URL (Optional)
            </Label>
            <div className="relative">
              <Input
                id="onboard-tenant-db"
                type={showDbUrl ? "text" : "password"}
                autoComplete="off"
                value={form.tenantDatabaseUrl}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    tenantDatabaseUrl: e.target.value,
                  }))
                }
                placeholder="postgresql://user:pass@host:5432/school_db"
                className="pr-9 font-mono text-xs"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowDbUrl((prev) => !prev)}
                aria-label={
                  showDbUrl ? "Hide database URL" : "Show database URL"
                }
                className="absolute inset-y-0 right-0 h-full w-9 text-muted-foreground hover:text-foreground"
              >
                {showDbUrl ? (
                  <FiEyeOff className="h-4 w-4" />
                ) : (
                  <FiEye className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Leave blank to create in Pending state. Paste a Prisma-initialized
              Postgres URL to seed CRM stages and activate immediately.
            </p>
          </div>
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form="onboard-school-form" disabled={saving}>
            {saving && <FiLoader className="size-3.5 animate-spin" />}
            {saving ? "Creating Tenant..." : "Create School & Admin"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
