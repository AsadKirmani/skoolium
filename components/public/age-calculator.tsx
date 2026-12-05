"use client";

import { useRef, useState } from "react";
import { FiCalendar, FiCheckCircle, FiInfo } from "react-icons/fi";

export interface AgeRule {
  programName: string;
  minMonths: number;
  maxMonths: number;
}

export function AgeCalculator({ rules }: { rules: AgeRule[] }) {
  const [dob, setDob] = useState("");

  const dateInputRef = useRef<HTMLInputElement>(null);

  function openDatePicker() {
    const el = dateInputRef.current;
    if (!el) return;
    if (typeof el.showPicker === "function") {
      el.showPicker();
    } else {
      el.focus();
    }
  }

  if (rules.length === 0) return null;

  let ageMonths: number | null = null;
  let matched: AgeRule[] = [];

  if (dob) {
    const birth = new Date(dob);
    const today = new Date();
    if (!Number.isNaN(birth.getTime()) && birth <= today) {
      const years = today.getFullYear() - birth.getFullYear();
      const months = today.getMonth() - birth.getMonth();
      const total =
        years * 12 + months - (today.getDate() < birth.getDate() ? 1 : 0);
      ageMonths = Math.max(0, total);
      matched = rules.filter(
        (r) => ageMonths! >= r.minMonths && ageMonths! <= r.maxMonths,
      );
    }
  }

  return (
    <div
      style={{ borderRadius: "var(--radius)" }}
      className="bg-white border border-slate-200 p-6 space-y-4"
    >
      <div className="flex items-center gap-2">
        <FiCalendar
          style={{ color: "var(--primary)" }}
          className="w-4 h-4 shrink-0"
        />
        <h2 className="text-base font-bold text-slate-900">
          Admission Age Eligibility Calculator
        </h2>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end gap-4">
        <div className="flex-1 max-w-xs">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Child&apos;s Date of Birth
          </label>
          <div className="relative">
            <input
              ref={dateInputRef}
              type="date"
              value={dob}
              max={new Date().toISOString().split("T")[0]}
              onChange={(e) => setDob(e.target.value)}
              style={{ borderRadius: "var(--radius)" }}
              className="w-full border border-slate-300 pl-3 pr-10 py-2 text-sm"
            />
            <button
              type="button"
              onClick={openDatePicker}
              aria-label="Open calendar"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <FiCalendar className="w-4 h-4" />
            </button>
          </div>
        </div>

        {ageMonths !== null && (
          <p className="text-xs text-slate-600 pb-2">
            Current Age:{" "}
            <strong className="text-slate-900">
              {Math.floor(ageMonths / 12)} yr {ageMonths % 12} mo
            </strong>{" "}
            ({ageMonths} months)
          </p>
        )}
      </div>

      {ageMonths !== null &&
        (matched.length > 0 ? (
          <div
            style={{ borderRadius: "var(--radius)" }}
            className="border border-emerald-200 bg-emerald-50/70 p-4 flex items-start gap-3 text-sm text-emerald-950"
          >
            <FiCheckCircle className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Eligible for: {matched.map((m) => m.programName).join(" / ")}
              </p>
              <p className="text-xs text-emerald-800 mt-0.5">
                You can proceed to the Admissions page to submit an enquiry.
              </p>
            </div>
          </div>
        ) : (
          <div
            style={{ borderRadius: "var(--radius)" }}
            className="border border-amber-200 bg-amber-50/80 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900"
          >
            <FiInfo className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              No exact age bracket matched. Please contact the admissions desk
              for guidance.
            </p>
          </div>
        ))}
    </div>
  );
}
