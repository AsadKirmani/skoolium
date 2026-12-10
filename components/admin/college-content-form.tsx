"use client";

import { useState } from "react";
import { FiCheck, FiPlus, FiSave, FiTrash2 } from "react-icons/fi";
import type { InstitutionContent } from "@/types/school";

type CollegeContent = NonNullable<InstitutionContent["college"]>;

export function CollegeContentForm({
  initialContent,
}: {
  initialContent: InstitutionContent;
}) {
  const [data, setData] = useState<CollegeContent>({
    affiliationDetails: initialContent.college?.affiliationDetails ?? "",
    naacGrade: initialContent.college?.naacGrade ?? "",
    nirfRank: initialContent.college?.nirfRank ?? "",
    prospectusUrl: initialContent.college?.prospectusUrl ?? "",
    academicCalendarUrl: initialContent.college?.academicCalendarUrl ?? "",
    placementOverview: initialContent.college?.placementOverview ?? "",
    scholarshipInfo: initialContent.college?.scholarshipInfo ?? "",
    placementStats: initialContent.college?.placementStats ?? [],
    topRecruiters: initialContent.college?.topRecruiters ?? [],
    facilities: initialContent.college?.facilities ?? [],
    researchHighlights: initialContent.college?.researchHighlights ?? [],
    clubsAndSocieties: initialContent.college?.clubsAndSocieties ?? [],
    committees: initialContent.college?.committees ?? [],
    accreditationDocs: initialContent.college?.accreditationDocs ?? [],
  });

  const [recruitersText, setRecruitersText] = useState(
    (initialContent.college?.topRecruiters ?? []).join(", "),
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    const payload: CollegeContent = {
      ...data,
      topRecruiters: recruitersText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const res = await fetch("/api/admin/institution-content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ college: payload }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save college info");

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

      {/* Affiliation, NAAC/NIRF & Prospectus */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">
          Affiliation, Accreditation &amp; Prospectus
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            value={data.affiliationDetails ?? ""}
            onChange={(e) =>
              setData({ ...data, affiliationDetails: e.target.value })
            }
            placeholder="University Affiliation / UGC Recognition"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
          <input
            value={data.naacGrade ?? ""}
            onChange={(e) => setData({ ...data, naacGrade: e.target.value })}
            placeholder="NAAC Grade (e.g. A+)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={data.nirfRank ?? ""}
            onChange={(e) => setData({ ...data, nirfRank: e.target.value })}
            placeholder="NIRF Ranking (optional)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={data.prospectusUrl ?? ""}
            onChange={(e) =>
              setData({ ...data, prospectusUrl: e.target.value })
            }
            placeholder="Prospectus / Brochure PDF URL (https://...)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={data.academicCalendarUrl ?? ""}
            onChange={(e) =>
              setData({ ...data, academicCalendarUrl: e.target.value })
            }
            placeholder="Academic Calendar PDF URL (https://...)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={data.scholarshipInfo ?? ""}
            onChange={(e) =>
              setData({ ...data, scholarshipInfo: e.target.value })
            }
            placeholder="Scholarship & financial aid information..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
        </div>
      </section>

      {/* Placements & Recruiters */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Placements, Internships &amp; Recruiters
          </h2>
          <button
            type="button"
            onClick={() =>
              setData({
                ...data,
                placementStats: [
                  ...(data.placementStats ?? []),
                  { label: "", value: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Stat
          </button>
        </div>

        <textarea
          rows={2}
          value={data.placementOverview ?? ""}
          onChange={(e) =>
            setData({ ...data, placementOverview: e.target.value })
          }
          placeholder="Placement cell & internship overview..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />

        <input
          value={recruitersText}
          onChange={(e) => setRecruitersText(e.target.value)}
          placeholder="Top Recruiters (comma separated, e.g. TCS, Infosys, Wipro, Deloitte)"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />

        {(data.placementStats ?? []).map((stat, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
            <input
              value={stat.label}
              onChange={(e) => {
                const next = [...(data.placementStats ?? [])];
                next[idx] = { ...next[idx], label: e.target.value };
                setData({ ...data, placementStats: next });
              }}
              placeholder="Metric (e.g. Highest Package)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-6"
            />
            <input
              value={stat.value}
              onChange={(e) => {
                const next = [...(data.placementStats ?? [])];
                next[idx] = { ...next[idx], value: e.target.value };
                setData({ ...data, placementStats: next });
              }}
              placeholder="Value (e.g. 14 LPA)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-5"
            />
            <button
              type="button"
              onClick={() =>
                setData({
                  ...data,
                  placementStats: (data.placementStats ?? []).filter(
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

      {/* Statutory Committees & Accreditation Docs */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Anti-Ragging, Grievance &amp; Statutory Committees
          </h2>
          <button
            type="button"
            onClick={() =>
              setData({
                ...data,
                committees: [
                  ...(data.committees ?? []),
                  { name: "", contactOrUrl: "", description: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Committee
          </button>
        </div>

        {(data.committees ?? []).map((c, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
            <input
              value={c.name}
              onChange={(e) => {
                const next = [...(data.committees ?? [])];
                next[idx] = { ...next[idx], name: e.target.value };
                setData({ ...data, committees: next });
              }}
              placeholder="Committee Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-4"
            />
            <input
              value={c.contactOrUrl ?? ""}
              onChange={(e) => {
                const next = [...(data.committees ?? [])];
                next[idx] = { ...next[idx], contactOrUrl: e.target.value };
                setData({ ...data, committees: next });
              }}
              placeholder="Helpline / Email / PDF URL"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-3"
            />
            <input
              value={c.description ?? ""}
              onChange={(e) => {
                const next = [...(data.committees ?? [])];
                next[idx] = { ...next[idx], description: e.target.value };
                setData({ ...data, committees: next });
              }}
              placeholder="Details"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-4"
            />
            <button
              type="button"
              onClick={() =>
                setData({
                  ...data,
                  committees: (data.committees ?? []).filter(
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

      {/* NAAC / NIRF Disclosures */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            NAAC / NIRF &amp; Accreditation Disclosures
          </h2>
          <button
            type="button"
            onClick={() =>
              setData({
                ...data,
                accreditationDocs: [
                  ...(data.accreditationDocs ?? []),
                  { title: "", fileUrl: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <FiPlus className="h-3.5 w-3.5" /> Add Document
          </button>
        </div>

        {(data.accreditationDocs ?? []).map((doc, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
            <input
              value={doc.title}
              onChange={(e) => {
                const next = [...(data.accreditationDocs ?? [])];
                next[idx] = { ...next[idx], title: e.target.value };
                setData({ ...data, accreditationDocs: next });
              }}
              placeholder="Document Title (e.g. NAAC SSR Report)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-5"
            />
            <input
              value={doc.fileUrl}
              onChange={(e) => {
                const next = [...(data.accreditationDocs ?? [])];
                next[idx] = { ...next[idx], fileUrl: e.target.value };
                setData({ ...data, accreditationDocs: next });
              }}
              placeholder="PDF URL (https://...)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-6"
            />
            <button
              type="button"
              onClick={() =>
                setData({
                  ...data,
                  accreditationDocs: (data.accreditationDocs ?? []).filter(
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
        {saving ? "Saving..." : saved ? "Saved" : "Save College Info"}
      </button>
    </form>
  );
}
