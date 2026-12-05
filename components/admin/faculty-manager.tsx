"use client";

import { useState } from "react";
import { FiEye, FiEyeOff, FiTrash2, FiUserCheck } from "react-icons/fi";

export interface FacultyItem {
  id: string;
  name: string;
  designation: string;
  department: string | null;
  qualification: string | null;
  experience: string | null;
  photoUrl: string | null;
  bio: string | null;
  displayOrder: number;
  isPublished: boolean;
}

export function FacultyManager({
  initialItems,
  canManage,
}: {
  initialItems: FacultyItem[];
  canManage: boolean;
}) {
  const [items, setItems] = useState<FacultyItem[]>(initialItems);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    designation: "",
    department: "",
    qualification: "",
    experience: "",
    photoUrl: "",
    bio: "",
    displayOrder: "0",
  });

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/faculty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          designation: form.designation,
          department: form.department || null,
          qualification: form.qualification || null,
          experience: form.experience || null,
          photoUrl: form.photoUrl || null,
          bio: form.bio || null,
          displayOrder: Number(form.displayOrder) || 0,
          isPublished: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add faculty member");

      setItems((prev) =>
        [data.member, ...prev].sort((a, b) => a.displayOrder - b.displayOrder)
      );
      setForm({
        name: "",
        designation: "",
        department: "",
        qualification: "",
        experience: "",
        photoUrl: "",
        bio: "",
        displayOrder: "0",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(item: FacultyItem) {
    const res = await fetch("/api/admin/faculty", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isPublished: !item.isPublished }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id ? { ...x, isPublished: !x.isPublished } : x
        )
      );
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/faculty?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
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
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Full Name *"
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.designation}
          onChange={(e) => setForm({ ...form, designation: e.target.value })}
          placeholder="Designation (e.g. PGT Physics) *"
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.department}
          onChange={(e) => setForm({ ...form, department: e.target.value })}
          placeholder="Department (e.g. Science)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.qualification}
          onChange={(e) => setForm({ ...form, qualification: e.target.value })}
          placeholder="Qualification (e.g. M.Sc., B.Ed.)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.experience}
          onChange={(e) => setForm({ ...form, experience: e.target.value })}
          placeholder="Experience (e.g. 12 Years)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.photoUrl}
          onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
          placeholder="Photo URL (https://... optional)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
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
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          placeholder="Short bio (optional)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2 lg:col-span-4"
        />

        <div className="flex items-center justify-between sm:col-span-2 lg:col-span-4">
          {error ? <p className="text-sm text-red-600">{error}</p> : <span />}
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Saving..." : "Add Faculty Member"}
          </button>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-10 text-center text-sm text-slate-500">
          No faculty members added yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 space-y-3"
            >
              <div className="flex items-start gap-3">
                {item.photoUrl ? (
                  <img
                    src={item.photoUrl}
                    alt={item.name}
                    className="h-12 w-12 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                    <FiUserCheck className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 truncate">
                    {item.name}
                  </h3>
                  <p className="text-xs font-medium text-slate-600">{item.designation}</p>
                  <p className="text-xs text-slate-500">
                    {[item.department, item.qualification, item.experience]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                </div>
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
                      {item.isPublished ? <FiEyeOff className="h-3.5 w-3.5" /> : <FiEye className="h-3.5 w-3.5" />}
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