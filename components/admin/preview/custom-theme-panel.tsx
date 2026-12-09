"use client";

import type { TenantThemeConfig } from "@/lib/theme-tokens";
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
          onChange={(e) => onUpdateColor("primary", e.target.value)}
          className="w-9 h-9 rounded cursor-pointer border border-slate-300 bg-transparent shrink-0"
        />
      </label>

      <label
        style={{ borderRadius: "var(--radius, 0.375rem)" }}
        className="flex items-center justify-between p-3 border border-slate-200 hover:bg-slate-50/70 transition cursor-pointer"
      >
        <div>
          <p className="text-sm font-medium text-slate-900">Highlight Color</p>
          <p className="text-xs text-slate-500">
            Announcement bar &amp; accents
          </p>
        </div>
        <input
          type="color"
          value={tokens.accent}
          onChange={(e) => onUpdateColor("accent", e.target.value)}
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
                onClick={() => onUpdateRadius(opt.value)}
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
  );
}