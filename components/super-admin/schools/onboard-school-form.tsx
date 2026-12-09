"use client";

import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import type { InstitutionType, OnboardSchoolInput } from "./types";

interface OnboardSchoolFormProps {
  onSubmit: (
    input: OnboardSchoolInput,
  ) => Promise<{ ok: boolean; error?: string }>;
  onSuccess: () => void;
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
    onSuccess();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
    >
      {formError && (
        <p
          role="alert"
          className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2"
        >
          {formError}
        </p>
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            School Name *
          </label>
          <input
            required
            minLength={2}
            maxLength={120}
            value={form.name}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, name: e.target.value }))
            }
            placeholder="e.g. St. Xavier's Academy"
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Subdomain Slug *
          </label>
          <input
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
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Institution Type *
          </label>
          <select
            value={form.schoolType}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                schoolType: e.target.value as InstitutionType,
              }))
            }
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
          >
            <option value="k12">K–12 School</option>
            <option value="preschool">Preschool / Playschool</option>
            <option value="college">College / Higher Education</option>
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Custom Domain (Optional)
          </label>
          <input
            value={form.customDomain}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, customDomain: e.target.value }))
            }
            placeholder="e.g. stxavierslucknow.in"
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            School Admin Name *
          </label>
          <input
            required
            minLength={2}
            maxLength={100}
            value={form.adminName}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, adminName: e.target.value }))
            }
            placeholder="e.g. Rajesh Verma"
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            School Admin Email *
          </label>
          <input
            type="email"
            required
            value={form.adminEmail}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, adminEmail: e.target.value }))
            }
            placeholder="admin@stxaviers.in"
            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Initial Password *
          </label>
          <div className="relative">
            <input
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
              className="w-full border border-slate-300 rounded-md px-3 py-2 pr-9 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 px-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              {showPassword ? (
                <FiEyeOff className="w-4 h-4" />
              ) : (
                <FiEye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="bg-emerald-700 text-white px-5 py-2 rounded-md text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
        >
          {saving ? "Creating Tenant..." : "Create School & Admin"}
        </button>
      </div>
    </form>
  );
}