"use client";

import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import type {
  DomainSyncResult,
  InstitutionType,
  OnboardSchoolInput,
} from "./types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface OnboardSchoolFormProps {
  onSubmit: (input: OnboardSchoolInput) => Promise<{
    ok: boolean;
    error?: string;
    domainSync?: DomainSyncResult | null;
  }>;
  onSuccess: (domainSync?: DomainSyncResult | null) => void;
}

const INITIAL_FORM: OnboardSchoolInput = {
  name: "",
  slug: "",
  customDomain: "",
  schoolType: "k12",
  adminName: "",
  adminEmail: "",
  adminPassword: "",
};

export function OnboardSchoolForm({
  onSubmit,
  onSuccess,
}: OnboardSchoolFormProps) {
  const [form, setForm] = useState<OnboardSchoolInput>(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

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
    onSuccess(result.domainSync);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-2xs"
    >
      <div className="border-b border-border pb-3">
        <h2 className="text-sm font-bold text-foreground">
          Onboard New Institution
        </h2>
        <p className="text-xs text-muted-foreground">
          Creates the tenant workspace, default CRM pipeline stages, and primary school admin account.
        </p>
      </div>

      {formError && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {formError}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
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
                slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
              }))
            }
            placeholder="e.g. stxaviers"
            className="font-mono"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="onboard-school-type">Institution Type *</Label>
          <select
            id="onboard-school-type"
            value={form.schoolType}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                schoolType: e.target.value as InstitutionType,
              }))
            }
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-2xs transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="k12">K–12 School</option>
            <option value="preschool">Preschool / Playschool</option>
            <option value="college">College / Higher Education</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="onboard-custom-domain">
            Custom Domain (Optional)
          </Label>
          <Input
            id="onboard-custom-domain"
            value={form.customDomain}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, customDomain: e.target.value }))
            }
            placeholder="e.g. stxavierslucknow.in"
            className="font-mono"
          />
        </div>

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
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 px-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {showPassword ? (
                <FiEyeOff className="h-4 w-4" />
              ) : (
                <FiEye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? "Creating Tenant..." : "Create School & Admin"}
        </Button>
      </div>
    </form>
  );
}