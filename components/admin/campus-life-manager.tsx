"use client";

import { useState } from "react";
import { FiCheck, FiPlus, FiSave, FiTrash2 } from "react-icons/fi";
import type { InstitutionContent } from "@/types/school";

type K12Content = NonNullable<InstitutionContent["k12"]>;

export function CampusLifeManager({
  initialContent,
}: {
  initialContent: InstitutionContent;
}) {
  const [k12, setK12] = useState<K12Content>({
    boardName: initialContent.k12?.boardName ?? "",
    affiliationNumber: initialContent.k12?.affiliationNumber ?? "",
    curriculumOverview: initialContent.k12?.curriculumOverview ?? "",
    academicCalendarUrl: initialContent.k12?.academicCalendarUrl ?? "",
    examScheduleUrl: initialContent.k12?.examScheduleUrl ?? "",
    handbookUrl: initialContent.k12?.handbookUrl ?? "",
    reportCardNote: initialContent.k12?.reportCardNote ?? "",
    transportRoutes: initialContent.k12?.transportRoutes ?? [],
    facilities: initialContent.k12?.facilities ?? [],
    clubsAndHouses: initialContent.k12?.clubsAndHouses ?? [],
  });

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const res = await fetch("/api/admin/institution-content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ k12 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save campus info");

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Affiliation & Academic Links */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">
          Board Affiliation, Academics &amp; Policies
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            value={k12.boardName ?? ""}
            onChange={(e) => setK12({ ...k12, boardName: e.target.value })}
            placeholder="Board (e.g. CBSE / ICSE / UP Board)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={k12.affiliationNumber ?? ""}
            onChange={(e) =>
              setK12({ ...k12, affiliationNumber: e.target.value })
            }
            placeholder="Affiliation Number"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={k12.academicCalendarUrl ?? ""}
            onChange={(e) =>
              setK12({ ...k12, academicCalendarUrl: e.target.value })
            }
            placeholder="Academic Calendar PDF URL (https://...)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={k12.examScheduleUrl ?? ""}
            onChange={(e) =>
              setK12({ ...k12, examScheduleUrl: e.target.value })
            }
            placeholder="Exam Schedule PDF URL (https://...)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={k12.handbookUrl ?? ""}
            onChange={(e) => setK12({ ...k12, handbookUrl: e.target.value })}
            placeholder="School Policies / Handbook PDF URL (https://...)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
          <textarea
            rows={2}
            value={k12.curriculumOverview ?? ""}
            onChange={(e) =>
              setK12({ ...k12, curriculumOverview: e.target.value })
            }
            placeholder="Curriculum & subject overview..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
          <textarea
            rows={2}
            value={k12.reportCardNote ?? ""}
            onChange={(e) => setK12({ ...k12, reportCardNote: e.target.value })}
            placeholder="Results / Report card distribution & assessment note..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
        </div>
      </section>

      {/* Transport Routes */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Transport Routes</h2>
          <button
            type="button"
            onClick={() =>
              setK12({
                ...k12,
                transportRoutes: [
                  ...(k12.transportRoutes ?? []),
                  { routeName: "", stops: "", timing: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Route
          </button>
        </div>

        {(k12.transportRoutes ?? []).map((route, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
            <input
              value={route.routeName}
              onChange={(e) => {
                const next = [...(k12.transportRoutes ?? [])];
                next[idx] = { ...next[idx], routeName: e.target.value };
                setK12({ ...k12, transportRoutes: next });
              }}
              placeholder="Route Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-3"
            />
            <input
              value={route.stops}
              onChange={(e) => {
                const next = [...(k12.transportRoutes ?? [])];
                next[idx] = { ...next[idx], stops: e.target.value };
                setK12({ ...k12, transportRoutes: next });
              }}
              placeholder="Major Stops"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-5"
            />
            <input
              value={route.timing ?? ""}
              onChange={(e) => {
                const next = [...(k12.transportRoutes ?? [])];
                next[idx] = { ...next[idx], timing: e.target.value };
                setK12({ ...k12, transportRoutes: next });
              }}
              placeholder="Timing"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-3"
            />
            <button
              type="button"
              onClick={() =>
                setK12({
                  ...k12,
                  transportRoutes: (k12.transportRoutes ?? []).filter(
                    (_, i) => i !== idx,
                  ),
                })
              }
              className="text-red-600 hover:text-red-700 p-2 cursor-pointer"
            >
              <FiTrash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </section>

      {/* Facilities */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Library, Labs, Sports &amp; Facilities
          </h2>
          <button
            type="button"
            onClick={() =>
              setK12({
                ...k12,
                facilities: [
                  ...(k12.facilities ?? []),
                  { name: "", description: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Facility
          </button>
        </div>

        {(k12.facilities ?? []).map((fac, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
            <input
              value={fac.name}
              onChange={(e) => {
                const next = [...(k12.facilities ?? [])];
                next[idx] = { ...next[idx], name: e.target.value };
                setK12({ ...k12, facilities: next });
              }}
              placeholder="Facility Name (e.g. Robotics Lab)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-4"
            />
            <input
              value={fac.description ?? ""}
              onChange={(e) => {
                const next = [...(k12.facilities ?? [])];
                next[idx] = { ...next[idx], description: e.target.value };
                setK12({ ...k12, facilities: next });
              }}
              placeholder="Short description"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-7"
            />
            <button
              type="button"
              onClick={() =>
                setK12({
                  ...k12,
                  facilities: (k12.facilities ?? []).filter(
                    (_, i) => i !== idx,
                  ),
                })
              }
              className="text-red-600 hover:text-red-700 p-2 cursor-pointer"
            >
              <FiTrash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </section>

      {/* Clubs & Houses */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Clubs, Houses &amp; Extracurriculars
          </h2>
          <button
            type="button"
            onClick={() =>
              setK12({
                ...k12,
                clubsAndHouses: [
                  ...(k12.clubsAndHouses ?? []),
                  { name: "", type: "club", description: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Item
          </button>
        </div>

        {(k12.clubsAndHouses ?? []).map((item, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
            <input
              value={item.name}
              onChange={(e) => {
                const next = [...(k12.clubsAndHouses ?? [])];
                next[idx] = { ...next[idx], name: e.target.value };
                setK12({ ...k12, clubsAndHouses: next });
              }}
              placeholder="Name (e.g. Tagore House / Eco Club)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-4"
            />
            <select
              value={item.type}
              onChange={(e) => {
                const next = [...(k12.clubsAndHouses ?? [])];
                next[idx] = {
                  ...next[idx],
                  type: e.target.value as "club" | "house" | "activity",
                };
                setK12({ ...k12, clubsAndHouses: next });
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2"
            >
              <option value="club">Club</option>
              <option value="house">House</option>
              <option value="activity">Activity</option>
            </select>
            <input
              value={item.description ?? ""}
              onChange={(e) => {
                const next = [...(k12.clubsAndHouses ?? [])];
                next[idx] = { ...next[idx], description: e.target.value };
                setK12({ ...k12, clubsAndHouses: next });
              }}
              placeholder="Short description"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-5"
            />
            <button
              type="button"
              onClick={() =>
                setK12({
                  ...k12,
                  clubsAndHouses: (k12.clubsAndHouses ?? []).filter(
                    (_, i) => i !== idx,
                  ),
                })
              }
              className="text-red-600 hover:text-red-700 p-2 cursor-pointer"
            >
              <FiTrash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </section>
      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
      >
        {saved ? (
          <FiCheck className="h-4 w-4" />
        ) : (
          <FiSave className="h-4 w-4" />
        )}
        {saving ? "Saving..." : saved ? "Saved" : "Save Campus & Academic Info"}
      </button>
    </form>
  );
}
