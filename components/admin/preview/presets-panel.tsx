"use client";

import { Check } from "lucide-react";
import { cn } from "cn";
import { INSTITUTION_CAPABILITIES } from "@/lib/institution-capabilities";
import type { SchoolType, ThemePreset } from "@/lib/theme-tokens";
import { Badge } from "@/components/ui/badge";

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
        <span className="text-xs font-medium text-muted-foreground">
          School Category
        </span>
        <Badge variant="secondary" className="rounded-full text-[11px]">
          {INSTITUTION_CAPABILITIES[schoolType].label}
        </Badge>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">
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
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary bg-accent/60 ring-1 ring-primary/30"
                    : "border-border bg-surface hover:border-border-strong hover:bg-surface-muted/50",
                )}
              >
                <span className="text-xs font-semibold text-foreground">
                  {preset.label}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span
                    className="size-4 rounded-full border border-border-strong"
                    style={{ backgroundColor: preset.tokens.primary }}
                  />
                  <span
                    className="size-4 rounded-full border border-border-strong"
                    style={{ backgroundColor: preset.tokens.accent }}
                  />
                  {active && <Check className="ml-0.5 size-3.5 text-primary" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}