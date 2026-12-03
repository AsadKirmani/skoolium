"use client";

import { useEffect, useState } from "react";
import { FiPlus, FiTrash2, FiEye, FiEyeOff, FiPaperclip } from "react-icons/fi";

interface Notice {
  id: string;
  title: string;
  category: string;
  noticeDate: string;
  attachmentUrl: string | null;
  isPublished: boolean;
}

const CATEGORIES = ["Admissions", "Exam", "Holiday", "PTM", "General"];

export default function NoticesManager() {
  const [items, setItems] = useState<Notice[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: "General",
    noticeDate: new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    attachmentUrl: "",
    isPublished: true,
  });

  async function loadNotices() {
    const res = await fetch("/api/admin/notices");
    if (res.ok) {
      const data = await res.json();
      setItems(data.notices);
    }
  }

  useEffect(() => {
    loadNotices();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const res = await fetch("/api/admin/notices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    setSaving(false);
    if (res.ok) {
      setForm((prev) => ({ ...prev, title: "", attachmentUrl: "" }));
      setShowForm(false);
      loadNotices();
    }
  }

  async function handleTogglePublish(notice: Notice) {
    const nextState = !notice.isPublished;
    const res = await fetch("/api/admin/notices", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: notice.id, isPublished: nextState }),
    });

    if (res.ok) {
      setItems((prev) =>
        prev.map((n) => (n.id === notice.id ? { ...n, isPublished: nextState } : n))
      );
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this notice permanently?")) return;

    const res = await fetch("/api/admin/notices", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });

    if (res.ok) {
      setItems((prev) => prev.filter((n) => n.id !== id));
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <button
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-md text-xs font-semibold hover:bg-slate-800 cursor-pointer"
        >
          <FiPlus /> {showForm ? "Cancel" : "Add New Notice"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Notice Title *
              </label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Winter Vacation Schedule (25 Dec – 05 Jan)"
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Display Date *
              </label>
              <input
                required
                value={form.noticeDate}
                onChange={(e) => setForm({ ...form, noticeDate: e.target.value })}
                placeholder="e.g. 03 Dec 2026"
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                PDF / Circular Link (Optional)
              </label>
              <input
                type="url"
                value={form.attachmentUrl}
                onChange={(e) => setForm({ ...form, attachmentUrl: e.target.value })}
                placeholder="https://..."
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                />
                Publish immediately
              </label>

              <button
                type="submit"
                disabled={saving}
                className="bg-emerald-700 text-white px-4 py-2 rounded-md text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
              >
                {saving ? "Saving..." : "Save Notice"}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
        {items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">
            No notices added yet. Click &ldquo;Add New Notice&rdquo; to publish one.
          </p>
        ) : (
          items.map((notice) => (
            <div
              key={notice.id}
              className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/60"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {notice.category}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      notice.isPublished
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {notice.isPublished ? "Live" : "Draft"}
                  </span>
                  <span className="text-xs text-slate-400">{notice.noticeDate}</span>
                </div>

                <p className="text-sm font-semibold text-slate-900">{notice.title}</p>

                {notice.attachmentUrl && (
                  <a
                    href={notice.attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                  >
                    <FiPaperclip /> View Attachment
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleTogglePublish(notice)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                  title={notice.isPublished ? "Move to Draft" : "Publish Live"}
                >
                  {notice.isPublished ? <FiEyeOff /> : <FiEye />}
                  {notice.isPublished ? "Unpublish" : "Publish"}
                </button>
                <button
                  onClick={() => handleDelete(notice.id)}
                  className="p-2 text-red-600 border border-red-200 rounded-md hover:bg-red-50 cursor-pointer"
                  title="Delete Notice"
                >
                  <FiTrash2 />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}