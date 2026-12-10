"use client";

import type { TenantThemeConfig } from "@/lib/theme-tokens";
import { Button } from "@/components/ui/button";
import { RADIUS_OPTIONS } from "./presets";

interface CustomThemePanelProps {
  tokens: TenantThemeConfig["tokens"];
  onUpdateColor: (field: "primary" | "accent", hex: string) => void;
  onUpdateRadius: (nextRadius: string) => void;
}

export function CustomThemePanel({
  tokens,
  onUpdateColor,
  onUpdateRadius,
}: CustomThemePanelProps) {
  return (
    <div className="space-y-4">
      <label className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/30 p-3 transition hover:border-border-strong cursor-pointer">
        <div>
          <p className="text-xs font-semibold text-foreground">
            Main Brand Color
          </p>
          <p className="text-[11px] text-muted-foreground">
            Buttons, header &amp; headings
          </p>
        </div>
        <input
          type="color"
          value={tokens.primary}
          onChange={(e) => onUpdateColor("primary", e.target.value)}
          className="size-8 shrink-0 cursor-pointer rounded-md border border-border-strong bg-transparent"
        />
      </label>

      <label className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/30 p-3 transition hover:border-border-strong cursor-pointer">
        <div>
          <p className="text-xs font-semibold text-foreground">
            Highlight Color
          </p>
          <p className="text-[11px] text-muted-foreground">
            Announcement bar &amp; accents
          </p>
        </div>
        <input
          type="color"
          value={tokens.accent}
          onChange={(e) => onUpdateColor("accent", e.target.value)}
          className="size-8 shrink-0 cursor-pointer rounded-md border border-border-strong bg-transparent"
        />
      </label>

      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">
          Corner Roundness
        </p>
        <div className="grid grid-cols-3 gap-2">
          {RADIUS_OPTIONS.map((opt) => {
            const active = tokens.radius === opt.value;
            return (
              <Button
                key={opt.value}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                onClick={() => onUpdateRadius(opt.value)}
              >
                {opt.label}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}