"use client";

import { useRef, useState } from "react";
import { FiCalendar, FiCheckCircle, FiInfo } from "react-icons/fi";
import { calculateAgeMonthsIst, formatDateInputIst } from "@/lib/date-utils";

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

  const now = new Date();
  const maxDobIst = formatDateInputIst(now);
  const ageMonths = dob ? calculateAgeMonthsIst(dob, now) : null;
  const matched =
    ageMonths !== null
      ? rules.filter(
          (r) => ageMonths >= r.minMonths && ageMonths <= r.maxMonths,
        )
      : [];

  return (
    <div
      style={{ borderRadius: "var(--radius)" }}
      className="space-y-4 border border-slate-200 bg-white p-6"
    >
      <div className="flex items-center gap-2">
        <FiCalendar
          style={{ color: "var(--primary)" }}
          className="h-4 w-4 shrink-0"
        />
        <h2 className="text-base font-bold text-slate-900">
          Admission Age Eligibility Calculator
        </h2>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="max-w-xs flex-1">
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Child&apos;s Date of Birth
          </label>
          <div className="relative">
            <input
              ref={dateInputRef}
              type="date"
              value={dob}
              max={maxDobIst}
              onChange={(e) => setDob(e.target.value)}
              style={{ borderRadius: "var(--radius)" }}
              className="w-full border border-slate-300 py-2 pl-3 pr-10 text-sm"
            />
            <button
              type="button"
              onClick={openDatePicker}
              aria-label="Open calendar"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-slate-500 hover:text-slate-900"
            >
              <FiCalendar className="h-4 w-4" />
            </button>
          </div>
        </div>

        {ageMonths !== null && (
          <p className="pb-2 text-xs text-slate-600">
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
            className="flex items-start gap-3 border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-950"
          >
            <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">
                Eligible for: {matched.map((m) => m.programName).join(" / ")}
              </p>
              <p className="mt-0.5 text-xs text-emerald-800">
                You can proceed to the Admissions page to submit an enquiry.
              </p>
            </div>
          </div>
        ) : (
          <div
            style={{ borderRadius: "var(--radius)" }}
            className="flex items-start gap-3 border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 sm:text-sm"
          >
            <FiInfo className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>
              No exact age bracket matched. Please contact the admissions desk
              for guidance.
            </p>
          </div>
        ))}
    </div>
  );
}
