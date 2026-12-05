"use client";

import { useEffect, useState } from "react";
import { FiPlus, FiExternalLink, FiPower } from "react-icons/fi";

interface SchoolRow {
  id: string;
  name: string;
  slug: string;
  schoolType: "preschool" | "k12" | "college";
  customDomain: string | null;
  isActive: boolean;
  createdAt: string;
}

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000"
const PROTOCOL = ROOT_DOMAIN.startsWith("localhost") ? "http" : "https";

export default function SchoolsManager() {
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    customDomain: "",
    schoolType: "k12",
    adminName: "",
    adminEmail: "",
    adminPassword: "",
  });

  async function loadSchools() {
    const res = await fetch("/api/super-admin/schools");
    if (res.ok) {
      const data = await res.json();
      setSchools(data.schools);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/super-admin/schools")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load schools");
        return data;
      })
      .then((data) => {
        if (active) setSchools(data.schools ?? []);
        setError(null);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load schools",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleOnboard(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const res = await fetch("/api/super-admin/schools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error || "Failed to onboard school");
      return;
    }

    setForm({
      name: "",
      slug: "",
      customDomain: "",
      schoolType: "k12",
      adminName: "",
      adminEmail: "",
      adminPassword: "",
    });
    setShowForm(false);
    loadSchools();
  }

  async function handleToggleActive(school: SchoolRow) {
    const nextState = !school.isActive;
    const res = await fetch("/api/super-admin/schools", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: school.id, isActive: nextState }),
    });

    if (res.ok) {
      setSchools((prev) =>
        prev.map((s) =>
          s.id === school.id ? { ...s, isActive: nextState } : s,
        ),
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-xs font-semibold hover:bg-slate-800 cursor-pointer"
        >
          <FiPlus /> {showForm ? "Cancel" : "Onboard New School"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleOnboard}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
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
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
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
                value={form.slug}
                onChange={(e) =>
                  setForm({
                    ...form,
                    slug: e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, ""),
                  })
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
                  setForm({ ...form, schoolType: e.target.value })
                }
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
              >
                <option value="k12">K–12 School</option>
                <option value="preschool">Preschool / Playschool</option>
                <option value="college">College / Higher Education</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Custom Domain (Optional)
              </label>
              <input
                value={form.customDomain}
                onChange={(e) =>
                  setForm({ ...form, customDomain: e.target.value })
                }
                placeholder="e.g. stxavierslucknow.in"
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                School Admin Email *
              </label>
              <input
                type="email"
                required
                value={form.adminEmail}
                onChange={(e) =>
                  setForm({ ...form, adminEmail: e.target.value })
                }
                placeholder="admin@stxaviers.in"
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Password *
              </label>
              <input
                type="text"
                required
                minLength={10}
                value={form.adminPassword}
                onChange={(e) =>
                  setForm({ ...form, adminPassword: e.target.value })
                }
                placeholder="Min 10 characters"
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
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
            ) : (
              schools.map((school) => {
                const liveUrl = school.customDomain
                  ? `https://${school.customDomain}`
                  : `${PROTOCOL}://${ROOT_DOMAIN}/${school.slug}`;
                const displayUrl =
                  school.customDomain || `${ROOT_DOMAIN}/${school.slug}`;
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
                        href={liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-blue-600 hover:underline"
                      >
                        { displayUrl }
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
                        onClick={() => handleToggleActive(school)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                      >
                        <FiPower />
                        {school.isActive ? "Suspend" : "Activate"}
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
