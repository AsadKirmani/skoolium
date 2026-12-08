import type { CSSProperties } from "react";

export type SchoolType = "preschool" | "k12" | "college";

export type ThemeTokens = {
  primary: string;
  primary_foreground: string;
  accent: string;
  accent_foreground: string;
  radius: string;
  font_heading: string;
};

export type TenantThemeConfig = {
  school_type: SchoolType;
  preset_id: string;
  tokens: ThemeTokens;
};

export interface ThemePreset {
  id: string;
  label: string;
  school_type: SchoolType;
  tokens: ThemeTokens;
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const CSS_LENGTH_RE = /^\d+(\.\d+)?(rem|px|em)$/;
const FONT_NAME_RE = /^[a-zA-Z0-9\s-]+$/;

function normalizeHex(hex: string): string {
  const clean = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      "#" +
      clean
        .split("")
        .map((c) => c + c)
        .join("")
        .toLowerCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return "#" + clean.toLowerCase();
  }
  return "#112b4f";
}

function sanitizeColor(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizeRadius(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return CSS_LENGTH_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizeFont(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return trimmed.length <= 60 && FONT_NAME_RE.test(trimmed)
    ? trimmed
    : fallback;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex).slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
  );
}

// Relative luminance per WCAG 2.x (0 = darkest, 1 = lightest)
export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

// Contrast ratio between two hex colors (1 to 21)
export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

// Picks #FFFFFF or #0F172A for readable text on top of `bgHex`
export function getReadableForeground(bgHex: string): "#FFFFFF" | "#0F172A" {
  const whiteContrast = getContrastRatio(bgHex, "#FFFFFF");
  const darkContrast = getContrastRatio(bgHex, "#0F172A");
  return whiteContrast >= darkContrast ? "#FFFFFF" : "#0F172A";
}

// Darkens a hex color step-by-step until contrast against #FFFFFF >= targetRatio (default 4.5)
export function autoFixContrastOnWhite(hex: string, targetRatio = 4.5): string {
  const current = normalizeHex(hex);
  if (getContrastRatio(current, "#FFFFFF") >= targetRatio) {
    return current;
  }

  const { r, g, b } = hexToRgb(current);
  for (let step = 1; step <= 100; step++) {
    const factor = 1 - step * 0.01;
    const candidate = rgbToHex(r * factor, g * factor, b * factor);
    if (getContrastRatio(candidate, "#FFFFFF") >= targetRatio) {
      return candidate;
    }
  }
  return "#0F172A";
}

export const SCHOOL_TYPE_DEFAULTS: Record<
  SchoolType,
  { radius: string; font_heading: string }
> = {
  preschool: { radius: "1rem", font_heading: "Fredoka" },
  k12: { radius: "0.375rem", font_heading: "Merriweather" },
  college: { radius: "0.375rem", font_heading: "Inter" },
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "sunny_play",
    label: "Sunny Play",
    school_type: "preschool",
    tokens: {
      primary: "#B45309", // 5.02:1 contrast on white (WCAG AA)
      primary_foreground: "#FFFFFF",
      accent: "#0284C7",
      accent_foreground: "#FFFFFF",
      radius: "1rem",
      font_heading: "Fredoka",
    },
  },
  {
    id: "meadow_sprout",
    label: "Meadow Sprout",
    school_type: "preschool",
    tokens: {
      primary: "#15803D",
      primary_foreground: "#FFFFFF",
      accent: "#C2410C",
      accent_foreground: "#FFFFFF",
      radius: "1rem",
      font_heading: "Fredoka",
    },
  },
  {
    id: "classic_crest",
    label: "Classic Crest",
    school_type: "k12",
    tokens: {
      primary: "#112B4F",
      primary_foreground: "#FFFFFF",
      accent: "#8A5300",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Merriweather",
    },
  },
  {
    id: "heritage_crimson",
    label: "Heritage Crimson",
    school_type: "k12",
    tokens: {
      primary: "#7F1D1D",
      primary_foreground: "#FFFFFF",
      accent: "#1D4ED8",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Merriweather",
    },
  },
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
    id: "academic_emerald",
    label: "Academic Emerald",
    school_type: "college",
    tokens: {
      primary: "#065F46",
      primary_foreground: "#FFFFFF",
      accent: "#1D4ED8",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Inter",
    },
  },
];

export function buildCssVariables(
  tokens?: Partial<ThemeTokens> | null,
): CSSProperties {
  return {
    "--primary": sanitizeColor(tokens?.primary, "#112b4f"),
    "--primary-foreground": sanitizeColor(
      tokens?.primary_foreground,
      "#FFFFFF",
    ),
    "--accent": sanitizeColor(tokens?.accent, "#8a5300"),
    "--accent-foreground": sanitizeColor(
      tokens?.accent_foreground,
      "#FFFFFF",
    ),
    "--radius": sanitizeRadius(tokens?.radius, "0.375rem"),
    "--font-heading": sanitizeFont(tokens?.font_heading, "Merriweather"),
  } as CSSProperties;
}
