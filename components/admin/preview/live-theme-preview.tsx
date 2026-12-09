"use client";

import { FiRotateCcw } from "react-icons/fi";
import type { SchoolType, TenantThemeConfig } from "@/lib/theme-tokens";

interface LiveThemePreviewProps {
  schoolName: string;
  schoolType: SchoolType;
  tokens: TenantThemeConfig["tokens"];
  hasUnsavedPreview: boolean;
  onReset: () => void;
}

export function LiveThemePreview({
  schoolName,
  schoolType,
  tokens,
  hasUnsavedPreview,
  onReset,
}: LiveThemePreviewProps) {
  return (
    <div className="lg:col-span-7 lg:sticky lg:top-6 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Live Preview
          </span>
          {hasUnsavedPreview && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
              Unsaved
            </span>
          )}
        </div>

        {hasUnsavedPreview && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <FiRotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Mock Browser Frame */}
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
        <div className="bg-slate-100 px-3 py-2 border-b border-slate-200 flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <span className="ml-2 text-[11px] text-slate-500 truncate">
            Not saved until you click Save Settings
          </span>
        </div>

        <div
          style={{
            backgroundColor: tokens.primary,
            color: tokens.primary_foreground,
          }}
          className="px-4 py-1.5 text-[11px] flex items-center justify-between"
        >
          <span>+91 98765 43210</span>
          {schoolType === "k12" && <span>TC Verification • Disclosure</span>}
        </div>

        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              style={{
                backgroundColor: tokens.primary,
                color: tokens.primary_foreground,
                borderRadius: tokens.radius,
              }}
              className="w-8 h-8 font-bold text-sm flex items-center justify-center shrink-0"
            >
              {schoolName.charAt(0) || "S"}
            </div>
            <span
              style={{
                color: tokens.primary,
                fontFamily: `${tokens.font_heading}, serif`,
              }}
              className="font-bold text-sm truncate"
            >
              {schoolName}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0">
            <span className="hidden sm:inline">Home</span>
            <span className="hidden sm:inline">Notices</span>
            <span
              style={{
                backgroundColor: tokens.primary,
                color: tokens.primary_foreground,
                borderRadius: tokens.radius,
              }}
              className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
            >
              Admissions
            </span>
          </div>
        </div>

        <div
          style={{
            backgroundColor: tokens.accent,
            color: tokens.accent_foreground,
          }}
          className="py-1.5 px-4 text-center text-[11px] font-semibold"
        >
          Admissions Open for New Session — Limited Seats Available
        </div>

        <div className="p-5 bg-slate-50/70 space-y-4">
          <div className="space-y-2">
            <span
              style={{ color: tokens.accent }}
              className="text-[10px] font-bold uppercase tracking-[0.2em]"
            >
              Welcome to
            </span>
            <h3
              style={{
                color: tokens.primary,
                fontFamily: `${tokens.font_heading}, serif`,
              }}
              className="text-xl font-bold leading-snug"
            >
              {schoolName}
            </h3>
            <p className="text-xs text-slate-600">
              Nurturing curiosity, discipline, and academic excellence in a
              supportive campus environment.
            </p>
            <div className="pt-1.5 flex flex-wrap gap-2">
              <span
                style={{
                  backgroundColor: tokens.primary,
                  color: tokens.primary_foreground,
                  borderRadius: tokens.radius,
                }}
                className="px-3.5 py-1.5 text-xs font-semibold"
              >
                Apply for Admission
              </span>
              <span
                style={{
                  borderColor: tokens.primary,
                  color: tokens.primary,
                  borderRadius: tokens.radius,
                }}
                className="px-3.5 py-1.5 text-xs font-semibold border bg-white"
              >
                Explore Campus
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div>
              <span
                style={{ color: tokens.accent }}
                className="text-[10px] font-bold uppercase tracking-[0.2em]"
              >
                Latest Updates
              </span>
              <h4
                style={{
                  color: tokens.primary,
                  fontFamily: `${tokens.font_heading}, serif`,
                }}
                className="text-sm font-bold"
              >
                Notice Board
              </h4>
            </div>

            <div
              style={{ borderRadius: tokens.radius }}
              className="bg-white border border-slate-200 p-3 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <span
                  style={{
                    backgroundColor: tokens.accent,
                    color: tokens.accent_foreground,
                    borderRadius: tokens.radius,
                  }}
                  className="inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                >
                  Admissions
                </span>
                <p className="text-xs font-medium text-slate-900 mt-1 truncate">
                  Admission Interaction Schedule Published
                </p>
              </div>
              <span className="text-[11px] text-slate-500 shrink-0">
                03 Dec 2026
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}