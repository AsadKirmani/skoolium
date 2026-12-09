"use client";

import { FiCheck } from "react-icons/fi";
import { INSTITUTION_CAPABILITIES } from "@/lib/institution-capabilities";
import type { SchoolType, ThemePreset } from "@/lib/theme-tokens";

interface PresetsPanelProps {
  schoolType: SchoolType;
  presets: readonly ThemePreset[];
  selectedPresetId: string;
  onSelectPreset: (preset: ThemePreset) => void;
}

export function PresetsPanel({
  schoolType,
  presets,
  selectedPresetId,
  onSelectPreset,
}: PresetsPanelProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-600">
          School Category
        </span>
        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
          {INSTITUTION_CAPABILITIES[schoolType].label}
        </span>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-600 mb-2">
          Color Themes
        </p>
        <div className="space-y-2">
          {presets.map((preset) => {
            const active = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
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
    </div>
  );
}