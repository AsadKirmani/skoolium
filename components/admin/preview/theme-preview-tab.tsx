"use client";

import { useMemo, useState } from "react";
import { FiAlertTriangle } from "react-icons/fi";
import { Tabs } from "@/components/ui/custom-tabs";
import {
  autoFixContrastOnWhite,
  getContrastRatio,
  getReadableForeground,
  type TenantThemeConfig,
  type ThemePreset,
} from "@/lib/theme-tokens";
import { CustomThemePanel } from "./custom-theme-panel";
import { LiveThemePreview } from "./live-theme-preview";
import { THEME_PRESETS } from "./presets";
import { PresetsPanel } from "./presets-panel";
import type { PreviewModeTab, ThemePreviewTabProps } from "./types";

export default function ThemePreviewTab({
  value,
  onChange,
  schoolName = "Your School Name",
  schoolType = "k12",
}: ThemePreviewTabProps) {
  const [savedSnapshot] = useState<TenantThemeConfig>(() =>
    JSON.parse(JSON.stringify(value)),
  );

  const [modeTab, setModeTab] = useState<PreviewModeTab>(() =>
    value.preset_id === "custom" ? "custom" : "presets",
  );

  const hasUnsavedPreview =
    JSON.stringify(value) !== JSON.stringify(savedSnapshot);

  const presets = useMemo(
    () => THEME_PRESETS.filter((p) => p.school_type === schoolType),
    [schoolType],
  );

  const contrast = useMemo(
    () => getContrastRatio(value.tokens.primary, "#FFFFFF"),
    [value.tokens.primary],
  );

  function selectPreset(preset: ThemePreset) {
    onChange({
      school_type: schoolType,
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
          <PresetsPanel
            schoolType={schoolType}
            presets={presets}
            selectedPresetId={value.preset_id}
            onSelectPreset={selectPreset}
          />
        ) : (
          <CustomThemePanel
            tokens={value.tokens}
            onUpdateColor={updateColor}
            onUpdateRadius={updateRadius}
          />
        )}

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

      <LiveThemePreview
        schoolName={schoolName}
        schoolType={schoolType}
        tokens={value.tokens}
        hasUnsavedPreview={hasUnsavedPreview}
        onReset={() => onChange(savedSnapshot)}
      />
    </div>
  );
}