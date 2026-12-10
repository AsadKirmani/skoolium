"use client";

import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import {
  autoFixContrastOnWhite,
  getContrastRatio,
  getReadableForeground,
  type TenantThemeConfig,
  type ThemePreset,
} from "@/lib/theme-tokens";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <Card className="border-border bg-surface shadow-none lg:col-span-5">
        <CardContent className="space-y-5 p-5">
          <Tabs
            value={modeTab}
            onValueChange={(nextVal) => {
              const nextTab = String(nextVal) as PreviewModeTab;
              setModeTab(nextTab);
              if (nextTab === "custom" && value.preset_id !== "custom") {
                onChange({ ...value, preset_id: "custom" });
              }
            }}
          >
            <TabsList className="w-full">
              <TabsTrigger value="presets" className="text-xs">
                Presets
              </TabsTrigger>
              <TabsTrigger value="custom" className="text-xs">
                Custom
              </TabsTrigger>
            </TabsList>
          </Tabs>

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
            <div className="flex items-center justify-between gap-3 rounded-lg border border-warning-border bg-warning-subtle p-3">
              <div className="flex items-start gap-2 text-xs text-warning">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>Main color is too light on a white background.</span>
              </div>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={fixPrimaryContrast}
              >
                Fix Color
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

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