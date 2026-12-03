"use client";

import { useMemo, useState } from "react";
import { FiAlertTriangle, FiCheck, FiRotateCcw } from "react-icons/fi";
import { Tabs } from "@/components/ui/tabs";
import {
  getContrastRatio,
  getReadableForeground,
  autoFixContrastOnWhite,
  type SchoolType,
  type TenantThemeConfig,
  type ThemePreset,
} from "@/lib/theme-tokens";

interface AppearanceTabProps {
  value: TenantThemeConfig;
  onChange: (next: TenantThemeConfig) => void;
  schoolName?: string;
}

const PRESETS: ThemePreset[] = [
  // Preschool (>= 4.5:1 primary on white)
  {
    id: "warm_sunshine",
    label: "Warm Sunshine",
    school_type: "preschool",
    tokens: {
      primary: "#9A3412",
      primary_foreground: "#FFFFFF",
      accent: "#0369A1",
      accent_foreground: "#FFFFFF",
      radius: "1rem",
      font_heading: "Fredoka",
    },
  },
  {
    id: "playful_meadow",
    label: "Playful Meadow",
    school_type: "preschool",
    tokens: {
      primary: "#15803D",
      primary_foreground: "#FFFFFF",
      accent: "#B45309",
      accent_foreground: "#FFFFFF",
      radius: "1rem",
      font_heading: "Fredoka",
    },
  },
  {
    id: "berry_sprout",
    label: "Berry Sprout",
    school_type: "preschool",
    tokens: {
      primary: "#831843",
      primary_foreground: "#FFFFFF",
      accent: "#0F766E",
      accent_foreground: "#FFFFFF",
      radius: "1rem",
      font_heading: "Fredoka",
    },
  },

  // K-12 (>= 4.5:1 primary on white)
  {
    id: "classic_navy",
    label: "Classic Navy",
    school_type: "k12",
    tokens: {
      primary: "#112B4F",
      primary_foreground: "#FFFFFF",
      accent: "#92400E",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Merriweather",
    },
  },
  {
    id: "royal_emerald",
    label: "Royal Emerald",
    school_type: "k12",
    tokens: {
      primary: "#065F46",
      primary_foreground: "#FFFFFF",
      accent: "#1E40AF",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Merriweather",
    },
  },
  {
    id: "heritage_maroon",
    label: "Heritage Maroon",
    school_type: "k12",
    tokens: {
      primary: "#7F1D1D",
      primary_foreground: "#FFFFFF",
      accent: "#0F766E",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Merriweather",
    },
  },

  // College (>= 4.5:1 primary on white)
  {
    id: "campus_slate",
    label: "Campus Slate",
    school_type: "college",
    tokens: {
      primary: "#0F172A",
      primary_foreground: "#FFFFFF",
      accent: "#0369A1",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Inter",
    },
  },
  {
    id: "academic_indigo",
    label: "Academic Indigo",
    school_type: "college",
    tokens: {
      primary: "#1E3A8A",
      primary_foreground: "#FFFFFF",
      accent: "#047857",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Inter",
    },
  },
  {
    id: "deep_teal",
    label: "Deep Teal",
    school_type: "college",
    tokens: {
      primary: "#134E4A",
      primary_foreground: "#FFFFFF",
      accent: "#9A3412",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Inter",
    },
  },
];

const CATEGORIES: { id: SchoolType; label: string }[] = [
  { id: "preschool", label: "Preschool" },
  { id: "k12", label: "K–12 School" },
  { id: "college", label: "College" },
];

const RADIUS_OPTIONS = [
  { label: "Sharp", value: "0.125rem" },
  { label: "Balanced", value: "0.375rem" },
  { label: "Soft", value: "1rem" },
];

export default function AppearanceTab({
  value,
  onChange,
  schoolName = "Your School Name",
}: AppearanceTabProps) {
  const [savedSnapshot] = useState<TenantThemeConfig>(() =>
    JSON.parse(JSON.stringify(value)),
  );

  const [modeTab, setModeTab] = useState<"presets" | "custom">(() =>
    value.preset_id === "custom" ? "custom" : "presets",
  );

  const hasUnsavedPreview =
    JSON.stringify(value) !== JSON.stringify(savedSnapshot);

  const presets = useMemo(
    () => PRESETS.filter((p) => p.school_type === value.school_type),
    [value.school_type],
  );

  const contrast = useMemo(
    () => getContrastRatio(value.tokens.primary, "#FFFFFF"),
    [value.tokens.primary],
  );

  function selectCategory(type: SchoolType) {
    const first = PRESETS.find((p) => p.school_type === type);
    if (!first) return;
    onChange({
      school_type: type,
      preset_id: first.id,
      tokens: { ...first.tokens },
    });
  }

  function selectPreset(preset: ThemePreset) {
    onChange({
      school_type: preset.school_type,
      preset_id: preset.id,
      tokens: { ...preset.tokens },
    });
  }

  function updateColor(field: "primary" | "accent", hex: string) {
    const fgField =
      field === "primary" ? "primary_foreground" : "accent_foreground";
    onChange({
      ...value,
      preset_id: "custom",
      tokens: {
        ...value.tokens,
        [field]: hex,
        [fgField]: getReadableForeground(hex),
      },
    });
  }

  function updateRadius(nextRadius: string) {
    onChange({
      ...value,
      preset_id: "custom",
      tokens: {
        ...value.tokens,
        radius: nextRadius,
      },
    });
  }

  function fixPrimaryContrast() {
    const fixed = autoFixContrastOnWhite(value.tokens.primary, 4.5);
    onChange({
      ...value,
      preset_id: "custom",
      tokens: {
        ...value.tokens,
        primary: fixed,
        primary_foreground: getReadableForeground(fixed),
      },
    });
  }

  const tokens = value.tokens;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT PANEL: PRESETS / CUSTOM TABS */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <Tabs
            value={modeTab}
            onChange={(nextTab) => {
              setModeTab(nextTab);
              if (nextTab === "custom" && value.preset_id !== "custom") {
                onChange({ ...value, preset_id: "custom" });
              }
            }}
            items={[
              { id: "presets", label: "Presets" },
              { id: "custom", label: "Custom" },
            ]}
          />
        </div>

        {modeTab === "presets" ? (
          <>
            {/* Category */}
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">
                School Category
              </p>
              <div className="grid grid-cols-3 gap-2">
                {CATEGORIES.map((cat) => {
                  const active = value.school_type === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => selectCategory(cat.id)}
                      style={{ borderRadius: "var(--radius, 0.375rem)" }}
                      className={`px-3 py-2 text-xs font-semibold border outline-none focus:outline-none transition cursor-pointer text-center ${
                        active
                          ? "bg-slate-900 text-white border-slate-900 ring-2 ring-slate-900/15"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 focus-visible:border-slate-400 focus-visible:ring-2 focus-visible:ring-slate-900/15"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Presets */}
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">
                Color Themes
              </p>
              <div className="space-y-2">
                {presets.map((preset) => {
                  const active = value.preset_id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => selectPreset(preset)}
                      style={{ borderRadius: "var(--radius, 0.375rem)" }}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 border text-left outline-none focus:outline-none transition cursor-pointer ${
                        active
                          ? "border-slate-900 bg-slate-50 ring-2 ring-slate-900/15"
                          : "border-slate-200 hover:bg-slate-50 focus-visible:border-slate-400 focus-visible:ring-2 focus-visible:ring-slate-900/15"
                      }`}
                    >
                      <span className="text-sm font-medium text-slate-900">
                        {preset.label}
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        <span
                          className="w-5 h-5 rounded-full border border-black/10"
                          style={{ backgroundColor: preset.tokens.primary }}
                        />
                        <span
                          className="w-5 h-5 rounded-full border border-black/10"
                          style={{ backgroundColor: preset.tokens.accent }}
                        />
                        {active && (
                          <FiCheck className="w-3.5 h-3.5 text-slate-900 ml-0.5" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <label
              style={{ borderRadius: "var(--radius, 0.375rem)" }}
              className="flex items-center justify-between p-3 border border-slate-200 hover:bg-slate-50/70 transition cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Main Brand Color
                </p>
                <p className="text-xs text-slate-500">
                  Buttons, header &amp; headings
                </p>
              </div>
              <input
                type="color"
                value={tokens.primary}
                onChange={(e) => updateColor("primary", e.target.value)}
                className="w-9 h-9 rounded cursor-pointer border border-slate-300 bg-transparent shrink-0"
              />
            </label>

            <label
              style={{ borderRadius: "var(--radius, 0.375rem)" }}
              className="flex items-center justify-between p-3 border border-slate-200 hover:bg-slate-50/70 transition cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Highlight Color
                </p>
                <p className="text-xs text-slate-500">
                  Announcement bar &amp; accents
                </p>
              </div>
              <input
                type="color"
                value={tokens.accent}
                onChange={(e) => updateColor("accent", e.target.value)}
                className="w-9 h-9 rounded cursor-pointer border border-slate-300 bg-transparent shrink-0"
              />
            </label>

            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">
                Corner Roundness
              </p>
              <div className="grid grid-cols-3 gap-2">
                {RADIUS_OPTIONS.map((opt) => {
                  const active = tokens.radius === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateRadius(opt.value)}
                      style={{ borderRadius: "var(--radius, 0.375rem)" }}
                      className={`px-3 py-2 text-xs font-semibold border outline-none focus:outline-none transition cursor-pointer ${
                        active
                          ? "bg-slate-900 text-white border-slate-900 ring-2 ring-slate-900/15"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 focus-visible:border-slate-400 focus-visible:ring-2 focus-visible:ring-slate-900/15"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Contrast warning only if custom color is hard to read on white */}
        {contrast < 4.5 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2 text-xs text-amber-900">
              <FiAlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>Main color is too light on white background.</span>
            </div>
            <button
              type="button"
              onClick={fixPrimaryContrast}
              className="px-3 py-1.5 rounded-md bg-amber-900 text-white text-xs font-semibold hover:bg-amber-800 shrink-0 cursor-pointer"
            >
              Fix Color
            </button>
          </div>
        )}
      </div>

      {/* RIGHT PANEL: STICKY LIVE WEBSITE PREVIEW */}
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
              onClick={() => onChange(savedSnapshot)}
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
            <span>TC Verification • Disclosure</span>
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
    </div>
  );
}
