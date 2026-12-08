"use client";

import { useEffect, useState } from "react";
import {
  FiPlus,
  FiExternalLink,
  FiPower,
  FiEye,
  FiEyeOff,
} from "react-icons/fi";

type InstitutionType = "preschool" | "k12" | "college";

interface SchoolRow {
  id: string;
  name: string;
  slug: string;
  schoolType: InstitutionType;
  customDomain: string | null;
  isActive: boolean;
  createdAt: string;
}

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000";
const PROTOCOL = ROOT_DOMAIN.startsWith("localhost") ? "http" : "https";

const INITIAL_FORM = {
  name: "",
  slug: "",
  customDomain: "",
  schoolType: "k12" as InstitutionType,
  adminName: "",
  adminEmail: "",
  adminPassword: "",
};

function sanitizeDomainHost(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .split("/")[0]
    .trim()
    .toLowerCase();
}

function buildLiveUrl(
  customDomain: string | null | undefined,
  slug: string,
): { href: string; label: string } {
  const cleanHost = sanitizeDomainHost(customDomain);
  if (cleanHost) {
    return { href: `https://${cleanHost}`, label: cleanHost };
  }
  const encodedSlug = encodeURIComponent(slug);
  return {
    href: `${PROTOCOL}://${ROOT_DOMAIN}/${encodedSlug}`,
    label: `${ROOT_DOMAIN}/${slug}`,
  };
}

export default function SchoolsManager() {
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showPassword, setShowPassword] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(INITIAL_FORM);

  async function loadSchools() {
    try {
      const res = await fetch("/api/super-admin/schools", {
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Failed to load schools");
        return;
      }
      setSchools(data?.schools ?? []);
      setError(null);
    } catch {
      setError("Network error while loading schools");
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/super-admin/schools", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load schools");
        }
        return data;
      })
      .then((data) => {
        setSchools(data?.schools ?? []);
        setError(null);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Failed to load schools",
        );
      })
      .finally(() => {
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  function toggleOnboardingForm() {
    setShowForm((prev) => {
      const next = !prev;
      if (!next) {
        setForm(INITIAL_FORM);
      }
      setError(null);
      return next;
    });
  }

  async function handleOnboard(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setError(null);

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      customDomain: sanitizeDomainHost(form.customDomain),
      schoolType: form.schoolType,
      adminName: form.adminName.trim(),
      adminEmail: form.adminEmail.trim().toLowerCase(),
      adminPassword: form.adminPassword,
    };

    try {
      const res = await fetch("/api/super-admin/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(data?.error || "Failed to onboard school");
        return;
      }

      setForm(INITIAL_FORM);
      setShowForm(false);
      await loadSchools();
    } catch {
      setError("Network error while creating school. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(school: SchoolRow) {
    if (togglingId) return;

    const nextState = !school.isActive;
    setTogglingId(school.id);
    setError(null);

    try {
      const res = await fetch("/api/super-admin/schools", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ id: school.id, isActive: nextState }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Failed to update school status");
        return;
      }

      setSchools((prev) =>
        prev.map((s) =>
          s.id === school.id ? { ...s, isActive: nextState } : s,
        ),
      );
    } catch {
      setError("Network error while updating school status");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={toggleOnboardingForm}
          className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-xs font-semibold hover:bg-slate-800 cursor-pointer"
        >
          <FiPlus /> {showForm ? "Cancel" : "Onboard New School"}
        </button>
      </div>

      {!showForm && error && (
        <div
          role="alert"
          className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-3"
        >
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleOnboard}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          {error && (
            <p
              role="alert"
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2"
            >
              {error}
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
                    slug: e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, ""),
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
                  setForm((prev) => ({
                    ...prev,
                    customDomain: e.target.value,
                  }))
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
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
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
      )}

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">School</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Live URL</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  Loading schools...
                </td>
              </tr>
            ) : schools.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  No institutions onboarded yet. Click &ldquo;Onboard New
                  School&rdquo; to create your first tenant.
                </td>
              </tr>
            ) : (
              schools.map((school) => {
                const live = buildLiveUrl(school.customDomain, school.slug);
                const isToggling = togglingId === school.id;

                return (
                  <tr key={school.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {school.name}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {school.schoolType}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={live.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-blue-600 hover:underline"
                      >
                        {live.label}
                        <FiExternalLink />
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                          school.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {school.isActive ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={isToggling}
                        onClick={() => handleToggleActive(school)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                      >
                        <FiPower />
                        {isToggling
                          ? "Updating..."
                          : school.isActive
                            ? "Suspend"
                            : "Activate"}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}