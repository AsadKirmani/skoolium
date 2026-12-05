"use client";

import { useState } from "react";
import type { MandatoryDisclosureInfo } from "@/types/school";

export function DisclosureInfoForm({
  initialInfo,
}: {
  initialInfo: MandatoryDisclosureInfo;
}) {
  const [info, setInfo] = useState<MandatoryDisclosureInfo>(initialInfo);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);

    try {
      const res = await fetch("/api/admin/disclosure/info", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(info),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      setStatus("Disclosure details saved.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Error saving details");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Section A: General Info */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">
          A. General Information
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            value={info.general?.affiliationNo ?? ""}
            onChange={(e) =>
              setInfo({ ...info, general: { ...info.general, affiliationNo: e.target.value } })
            }
            placeholder="Affiliation No. (e.g. 2130456)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={info.general?.schoolCode ?? ""}
            onChange={(e) =>
              setInfo({ ...info, general: { ...info.general, schoolCode: e.target.value } })
            }
            placeholder="School Code (e.g. 60123)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={info.general?.principalName ?? ""}
            onChange={(e) =>
              setInfo({ ...info, general: { ...info.general, principalName: e.target.value } })
            }
            placeholder="Principal Name"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={info.general?.principalQualification ?? ""}
            onChange={(e) =>
              setInfo({
                ...info,
                general: { ...info.general, principalQualification: e.target.value },
              })
            }
            placeholder="Principal Qualification (e.g. M.Sc, B.Ed)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </section>

      {/* Section D: Teaching Staff */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">
          D. Staff (Teaching)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="number"
            min={0}
            value={info.staff?.totalTeachers ?? ""}
            onChange={(e) =>
              setInfo({ ...info, staff: { ...info.staff, totalTeachers: Number(e.target.value) } })
            }
            placeholder="Total Teachers"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={0}
            value={info.staff?.pgt ?? ""}
            onChange={(e) =>
              setInfo({ ...info, staff: { ...info.staff, pgt: Number(e.target.value) } })
            }
            placeholder="PGT Count"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={0}
            value={info.staff?.tgt ?? ""}
            onChange={(e) =>
              setInfo({ ...info, staff: { ...info.staff, tgt: Number(e.target.value) } })
            }
            placeholder="TGT Count"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={0}
            value={info.staff?.prt ?? ""}
            onChange={(e) =>
              setInfo({ ...info, staff: { ...info.staff, prt: Number(e.target.value) } })
            }
            placeholder="PRT Count"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={info.staff?.teacherSectionRatio ?? ""}
            onChange={(e) =>
              setInfo({ ...info, staff: { ...info.staff, teacherSectionRatio: e.target.value } })
            }
            placeholder="Teacher-Section Ratio (e.g. 1:1.5)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={info.staff?.specialEducator ?? ""}
            onChange={(e) =>
              setInfo({ ...info, staff: { ...info.staff, specialEducator: e.target.value } })
            }
            placeholder="Special Educator Name/Status"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={info.staff?.counsellor ?? ""}
            onChange={(e) =>
              setInfo({ ...info, staff: { ...info.staff, counsellor: e.target.value } })
            }
            placeholder="Counsellor & Wellness Teacher"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
        </div>
      </section>

      {/* Section E: Infrastructure */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">
          E. School Infrastructure
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <input
            value={info.infrastructure?.campusAreaSqMtr ?? ""}
            onChange={(e) =>
              setInfo({
                ...info,
                infrastructure: { ...info.infrastructure, campusAreaSqMtr: e.target.value },
              })
            }
            placeholder="Total Campus Area (in sq mtr)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={info.infrastructure?.classroomsCount ?? ""}
            onChange={(e) =>
              setInfo({
                ...info,
                infrastructure: { ...info.infrastructure, classroomsCount: e.target.value },
              })
            }
            placeholder="Classrooms (No. & Size)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={info.infrastructure?.labsCount ?? ""}
            onChange={(e) =>
              setInfo({
                ...info,
                infrastructure: { ...info.infrastructure, labsCount: e.target.value },
              })
            }
            placeholder="Labs incl. Computer Lab"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={0}
            value={info.infrastructure?.girlsToilets ?? ""}
            onChange={(e) =>
              setInfo({
                ...info,
                infrastructure: { ...info.infrastructure, girlsToilets: Number(e.target.value) },
              })
            }
            placeholder="No. of Girls Toilets"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={0}
            value={info.infrastructure?.boysToilets ?? ""}
            onChange={(e) =>
              setInfo({
                ...info,
                infrastructure: { ...info.infrastructure, boysToilets: Number(e.target.value) },
              })
            }
            placeholder="No. of Boys Toilets"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={info.infrastructure?.inspectionVideoUrl ?? ""}
            onChange={(e) =>
              setInfo({
                ...info,
                infrastructure: { ...info.infrastructure, inspectionVideoUrl: e.target.value },
              })
            }
            placeholder="YouTube Inspection Video URL"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(info.infrastructure?.internetFacility)}
            onChange={(e) =>
              setInfo({
                ...info,
                infrastructure: { ...info.infrastructure, internetFacility: e.target.checked },
              })
            }
          />
          Internet Facility Available
        </label>
      </section>

      <div className="flex items-center justify-between">
        {status ? <p className="text-sm text-emerald-700">{status}</p> : <span />}
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Disclosure Details"}
        </button>
      </div>
    </form>
  );
}