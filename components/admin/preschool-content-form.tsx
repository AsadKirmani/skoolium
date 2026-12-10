"use client";

import { useState } from "react";
import { FiCheck, FiPlus, FiSave, FiTrash2 } from "react-icons/fi";
import type { InstitutionContent } from "@/types/school";

type PreschoolContent = NonNullable<InstitutionContent["preschool"]>;

export function PreschoolContentForm({
  initialContent,
}: {
  initialContent: InstitutionContent;
}) {
  const [data, setData] = useState<PreschoolContent>({
    curriculumApproach: initialContent.preschool?.curriculumApproach ?? "",
    teacherChildRatio: initialContent.preschool?.teacherChildRatio ?? "",
    daycareTimings: initialContent.preschool?.daycareTimings ?? "",
    daycareDetails: initialContent.preschool?.daycareDetails ?? "",
    safetyAndCctvPolicy: initialContent.preschool?.safetyAndCctvPolicy ?? "",
    transportInfo: initialContent.preschool?.transportInfo ?? "",
    holidayCalendarUrl: initialContent.preschool?.holidayCalendarUrl ?? "",
    ageCriteria: initialContent.preschool?.ageCriteria ?? [
      { programName: "Playgroup", minMonths: 18, maxMonths: 30 },
      { programName: "Nursery", minMonths: 30, maxMonths: 42 },
      { programName: "LKG", minMonths: 42, maxMonths: 54 },
      { programName: "UKG", minMonths: 54, maxMonths: 66 },
    ],
    parentTestimonials: initialContent.preschool?.parentTestimonials ?? [],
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
        body: JSON.stringify({ preschool: data }),
      });
      const json = await res.json();
      if (!res.ok)
        throw new Error(json.error || "Failed to save preschool info");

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

      {/* Curriculum, Ratio & Daycare */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">
          Curriculum, Ratio &amp; Daycare
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            value={data.teacherChildRatio ?? ""}
            onChange={(e) =>
              setData({ ...data, teacherChildRatio: e.target.value })
            }
            placeholder="Teacher-to-Child Ratio (e.g. 1:8)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={data.daycareTimings ?? ""}
            onChange={(e) =>
              setData({ ...data, daycareTimings: e.target.value })
            }
            placeholder="Daycare Timings (e.g. 8:30 AM – 6:30 PM)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={data.holidayCalendarUrl ?? ""}
            onChange={(e) =>
              setData({ ...data, holidayCalendarUrl: e.target.value })
            }
            placeholder="Holiday Calendar PDF URL (https://...)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
          <textarea
            rows={2}
            value={data.curriculumApproach ?? ""}
            onChange={(e) =>
              setData({ ...data, curriculumApproach: e.target.value })
            }
            placeholder="Play-based / Montessori / activity-based curriculum details..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
          <textarea
            rows={2}
            value={data.daycareDetails ?? ""}
            onChange={(e) =>
              setData({ ...data, daycareDetails: e.target.value })
            }
            placeholder="Daycare, extended care & after-school programme details..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
        </div>
      </section>

      {/* Safety, CCTV & Transport */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">
          Safety, Hygiene, CCTV &amp; Pickup/Drop
        </h2>
        <textarea
          rows={3}
          value={data.safetyAndCctvPolicy ?? ""}
          onChange={(e) =>
            setData({ ...data, safetyAndCctvPolicy: e.target.value })
          }
          placeholder="Safety, hygiene, CCTV monitoring & child protection policy..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <textarea
          rows={2}
          value={data.transportInfo ?? ""}
          onChange={(e) => setData({ ...data, transportInfo: e.target.value })}
          placeholder="Transport / GPS van & verified pickup-drop policy..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </section>

      {/* Age Calculator Rules */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Age Calculator Criteria (in Months)
            </h2>
            <p className="text-xs text-slate-500">
              Powers the interactive Admission Age Calculator on your public
              website.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setData({
                ...data,
                ageCriteria: [
                  ...(data.ageCriteria ?? []),
                  { programName: "", minMonths: 24, maxMonths: 36 },
                ],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Rule
          </button>
        </div>

        {(data.ageCriteria ?? []).map((rule, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
            <input
              value={rule.programName}
              onChange={(e) => {
                const next = [...(data.ageCriteria ?? [])];
                next[idx] = { ...next[idx], programName: e.target.value };
                setData({ ...data, ageCriteria: next });
              }}
              placeholder="Programme (e.g. Nursery)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-5"
            />
            <input
              type="number"
              min={6}
              max={120}
              value={rule.minMonths}
              onChange={(e) => {
                const next = [...(data.ageCriteria ?? [])];
                next[idx] = { ...next[idx], minMonths: Number(e.target.value) };
                setData({ ...data, ageCriteria: next });
              }}
              placeholder="Min Months"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-3"
            />
            <input
              type="number"
              min={6}
              max={120}
              value={rule.maxMonths}
              onChange={(e) => {
                const next = [...(data.ageCriteria ?? [])];
                next[idx] = { ...next[idx], maxMonths: Number(e.target.value) };
                setData({ ...data, ageCriteria: next });
              }}
              placeholder="Max Months"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-3"
            />
            <button
              type="button"
              onClick={() =>
                setData({
                  ...data,
                  ageCriteria: (data.ageCriteria ?? []).filter(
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

      {/* Parent Testimonials */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Parent Testimonials
          </h2>
          <button
            type="button"
            onClick={() =>
              setData({
                ...data,
                parentTestimonials: [
                  ...(data.parentTestimonials ?? []),
                  { parentName: "", childProgram: "", quote: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Testimonial
          </button>
        </div>

        {(data.parentTestimonials ?? []).map((item, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
            <input
              value={item.parentName}
              onChange={(e) => {
                const next = [...(data.parentTestimonials ?? [])];
                next[idx] = { ...next[idx], parentName: e.target.value };
                setData({ ...data, parentTestimonials: next });
              }}
              placeholder="Parent Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-3"
            />
            <input
              value={item.childProgram ?? ""}
              onChange={(e) => {
                const next = [...(data.parentTestimonials ?? [])];
                next[idx] = { ...next[idx], childProgram: e.target.value };
                setData({ ...data, parentTestimonials: next });
              }}
              placeholder="Programme (e.g. Nursery)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-3"
            />
            <input
              value={item.quote}
              onChange={(e) => {
                const next = [...(data.parentTestimonials ?? [])];
                next[idx] = { ...next[idx], quote: e.target.value };
                setData({ ...data, parentTestimonials: next });
              }}
              placeholder="Parent feedback..."
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-5"
            />
            <button
              type="button"
              onClick={() =>
                setData({
                  ...data,
                  parentTestimonials: (data.parentTestimonials ?? []).filter(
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
        {saving ? "Saving..." : saved ? "Saved" : "Save Preschool Info"}
      </button>
    </form>
  );
}
