"use client";

import { useMemo, useState } from "react";
import { FiAward, FiTrash2 } from "react-icons/fi";

export interface AchievementItem {
  id: string;
  groupLabel: string;
  session: string;
  studentName: string;
  scoreOrTitle: string;
  rankBadge: string | null;
  imageUrl: string | null;
  displayOrder: number;
}

export function AchievementsManager({
  initialItems,
  canDelete,
}: {
  initialItems: AchievementItem[];
  canDelete: boolean;
}) {
  const [items, setItems] = useState<AchievementItem[]>(initialItems);
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    groupLabel: "",
    session: "2025-26",
    studentName: "",
    scoreOrTitle: "",
    rankBadge: "",
    imageUrl: "",
    displayOrder: "0",
  });

  const groups = useMemo(
    () => Array.from(new Set(items.map((i) => i.groupLabel))),
    [items]
  );

  const filtered = useMemo(() => {
    if (groupFilter === "all") return items;
    return items.filter((item) => item.groupLabel === groupFilter);
  }, [items, groupFilter]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/achievements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupLabel: form.groupLabel,
          session: form.session,
          studentName: form.studentName,
          scoreOrTitle: form.scoreOrTitle,
          rankBadge: form.rankBadge || null,
          imageUrl: form.imageUrl || null,
          displayOrder: Number(form.displayOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add achievement");

      setItems((prev) =>
        [data.achievement, ...prev].sort(
          (a, b) => a.displayOrder - b.displayOrder
        )
      );
      setForm({
        groupLabel: form.groupLabel,
        session: form.session,
        studentName: "",
        scoreOrTitle: "",
        rankBadge: "",
        imageUrl: "",
        displayOrder: "0",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(
      `/api/admin/achievements?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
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
          value={form.groupLabel}
          onChange={(e) => setForm({ ...form, groupLabel: e.target.value })}
          placeholder="Group (e.g. Class XII Toppers)"
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.session}
          onChange={(e) => setForm({ ...form, session: e.target.value })}
          placeholder="Session (e.g. 2025-26)"
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.studentName}
          onChange={(e) => setForm({ ...form, studentName: e.target.value })}
          placeholder="Student Name"
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.scoreOrTitle}
          onChange={(e) => setForm({ ...form, scoreOrTitle: e.target.value })}
          placeholder="Score / Title (e.g. 98.6% Science)"
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.rankBadge}
          onChange={(e) => setForm({ ...form, rankBadge: e.target.value })}
          placeholder="Rank Badge (optional, e.g. 1st Rank)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.imageUrl}
          onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
          placeholder="Photo URL (https://... optional)"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
        />
        <input
          type="number"
          min={0}
          value={form.displayOrder}
          onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
          placeholder="Display Order"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />

        <div className="flex items-center justify-between sm:col-span-2 lg:col-span-4">
          {error ? <p className="text-sm text-red-600">{error}</p> : <span />}
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Add Achievement"}
          </button>
        </div>
      </form>

      {/* Group Filter */}
      {groups.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGroupFilter("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              groupFilter === "all"
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            All ({items.length})
          </button>
          {groups.map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setGroupFilter(grp)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                groupFilter === grp
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {grp}
            </button>
          ))}
        </div>
      )}

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-10 text-center text-sm text-slate-500">
          No achievements added yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    <FiAward className="h-3 w-3" />
                    {item.groupLabel}
                  </span>
                  <span className="text-xs text-slate-400">
                    {item.session} • #{item.displayOrder}
                  </span>
                </div>

                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.studentName}
                    className="h-36 w-full rounded-lg border border-slate-100 object-cover"
                  />
                )}

                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {item.studentName}
                  </h3>
                  {item.rankBadge && (
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      {item.rankBadge}
                    </span>
                  )}
                </div>

                <p className="text-xs font-medium text-slate-600">
                  {item.scoreOrTitle}
                </p>
              </div>

              {canDelete && (
                <div className="flex justify-end border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}