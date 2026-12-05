"use client";

import { useState } from "react";
import { FiBookOpen, FiEye, FiEyeOff, FiTrash2 } from "react-icons/fi";
import type { SchoolType } from "@/types/school";

const TYPE_CONFIG: Record<
  SchoolType,
  {
    defaultCategory: string;
    categoryPlaceholder: string;
    titlePlaceholder: string;
    eligibilityPlaceholder: string;
    durationPlaceholder: string;
    ctaLabel: string;
  }
> = {
  preschool: {
    defaultCategory: "Early Years",
    categoryPlaceholder: "Group (e.g. Early Years, Foundation)",
    titlePlaceholder: "Programme (e.g. Playgroup, Nursery, LKG, UKG)",
    eligibilityPlaceholder: "Age Eligibility (e.g. 2.5 to 3.5 Years)",
    durationPlaceholder: "Timings / Duration (e.g. 9:00 AM – 12:00 PM)",
    ctaLabel: "Add Programme",
  },
  k12: {
    defaultCategory: "Primary",
    categoryPlaceholder: "Wing (e.g. Primary, Senior Secondary)",
    titlePlaceholder: "Class / Stream (e.g. Class XI — Science)",
    eligibilityPlaceholder: "Eligibility (e.g. Min 75% in Class X)",
    durationPlaceholder: "Age / Duration (optional)",
    ctaLabel: "Add Class / Stream",
  },
  college: {
    defaultCategory: "UG",
    categoryPlaceholder: "Level (e.g. UG, PG, Diploma, Certificate)",
    titlePlaceholder: "Course (e.g. B.Sc. Computer Science)",
    eligibilityPlaceholder: "Eligibility (e.g. 10+2 with Maths, min 50%)",
    durationPlaceholder: "Duration (e.g. 3 Years / 6 Semesters)",
    ctaLabel: "Add Course",
  },
};

export interface ProgramItem {
  id: string;
  category: string;
  title: string;
  eligibility: string | null;
  durationOrAge: string | null;
  feeSummary: string | null;
  intake: string | null;
  description: string | null;
  syllabusUrl: string | null;
  displayOrder: number;
  isPublished: boolean;
}

export function ProgramsManager({
  schoolType,
  initialItems,
  canManage,
}: {
  schoolType: SchoolType;
  initialItems: ProgramItem[];
  canManage: boolean;
}) {
  const [items, setItems] = useState<ProgramItem[]>(initialItems);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cfg = TYPE_CONFIG[schoolType];

  const [form, setForm] = useState({
    category: cfg.defaultCategory,
    title: "",
    eligibility: "",
    durationOrAge: "",
    feeSummary: "",
    intake: "",
    description: "",
    syllabusUrl: "",
    displayOrder: "0",
  });

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/programs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: form.category,
          title: form.title,
          eligibility: form.eligibility || null,
          durationOrAge: form.durationOrAge || null,
          feeSummary: form.feeSummary || null,
          intake: form.intake || null,
          description: form.description || null,
          syllabusUrl: form.syllabusUrl || null,
          displayOrder: Number(form.displayOrder) || 0,
          isPublished: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add class/program");

      setItems((prev) =>
        [data.program, ...prev].sort((a, b) => a.displayOrder - b.displayOrder),
      );
      setForm({
        category: form.category,
        title: "",
        eligibility: "",
        durationOrAge: "",
        feeSummary: "",
        intake: "",
        description: "",
        syllabusUrl: "",
        displayOrder: "0",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(item: ProgramItem) {
    const res = await fetch("/api/admin/programs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isPublished: !item.isPublished }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id ? { ...x, isPublished: !x.isPublished } : x,
        ),
      );
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(
      `/api/admin/programs?id=${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      },
    );
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== id));
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <input
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          placeholder={cfg.categoryPlaceholder}
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder={cfg.titlePlaceholder}
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.eligibility}
          onChange={(e) => setForm({ ...form, eligibility: e.target.value })}
          placeholder={cfg.eligibilityPlaceholder}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.feeSummary}
          onChange={(e) => setForm({ ...form, feeSummary: e.target.value })}
          placeholder="Fee Summary (e.g. ₹4,500 / month)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.durationOrAge}
          onChange={(e) => setForm({ ...form, durationOrAge: e.target.value })}
          placeholder={cfg.durationPlaceholder}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.intake}
          onChange={(e) => setForm({ ...form, intake: e.target.value })}
          placeholder="Seats / Intake (e.g. 40 per section)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.syllabusUrl}
          onChange={(e) => setForm({ ...form, syllabusUrl: e.target.value })}
          placeholder="Syllabus / Fee PDF URL (https://...)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="number"
          min={0}
          value={form.displayOrder}
          onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
          placeholder="Order"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <textarea
          rows={2}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Subjects offered, curriculum highlights..."
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2 lg:col-span-4"
        />

        <div className="flex items-center justify-between sm:col-span-2 lg:col-span-4">
          {error ? <p className="text-sm text-red-600">{error}</p> : <span />}
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Saving..." : cfg.ctaLabel}
          </button>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-10 text-center text-sm text-slate-500">
          No classes or fee structures added yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    <FiBookOpen className="h-3 w-3" />
                    {item.category}
                  </span>
                  <span className="text-xs text-slate-400">
                    #{item.displayOrder}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.title}
                </h3>
                {item.feeSummary && (
                  <p className="text-xs font-semibold text-emerald-700">
                    {item.feeSummary}
                  </p>
                )}
                {item.eligibility && (
                  <p className="text-xs text-slate-600">
                    Eligibility: {item.eligibility}
                  </p>
                )}
                {item.description && (
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span
                  className={`text-xs font-medium ${
                    item.isPublished ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {item.isPublished ? "Published" : "Hidden"}
                </span>

                {canManage && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(item)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      {item.isPublished ? (
                        <FiEyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <FiEye className="h-3.5 w-3.5" />
                      )}
                      {item.isPublished ? "Hide" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
                    >
                      <FiTrash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
