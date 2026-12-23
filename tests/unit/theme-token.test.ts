import { describe, expect, it } from "vitest";
import {
  autoFixContrastOnWhite,
  buildCssVariables,
  getContrastRatio,
  getReadableForeground,
  getRelativeLuminance,
  SCHOOL_TYPE_DEFAULTS,
  THEME_PRESETS,
} from "@/lib/theme-tokens";

describe("WCAG luminance and contrast helpers", () => {
  it("computes relative luminance for black, white, 3-digit hex, and invalid fallback", () => {
    expect(getRelativeLuminance("#000000")).toBe(0);
    expect(getRelativeLuminance("#FFFFFF")).toBe(1);
    expect(getRelativeLuminance("#fff")).toBe(1);
    expect(getRelativeLuminance("not-a-color")).toBeCloseTo(
      getRelativeLuminance("#112b4f"),
      6,
    );
  });

  it("computes symmetric contrast ratios within 1..21", () => {
    expect(getContrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(getContrastRatio("#112B4F", "#112B4F")).toBeCloseTo(1, 5);
    expect(getContrastRatio("#112B4F", "#FFFFFF")).toBeCloseTo(
      getContrastRatio("#FFFFFF", "#112B4F"),
      6,
    );
    expect(getContrastRatio("#B45309", "#FFFFFF")).toBeCloseTo(5.02, 1);
  });

  it("picks readable foreground text for dark and light backgrounds", () => {
    expect(getReadableForeground("#0F172A")).toBe("#FFFFFF");
    expect(getReadableForeground("#112B4F")).toBe("#FFFFFF");
    expect(getReadableForeground("#000000")).toBe("#FFFFFF");
    expect(getReadableForeground("#FFFFFF")).toBe("#0F172A");
    expect(getReadableForeground("#FDE047")).toBe("#0F172A");
    expect(getReadableForeground("#FEF3C7")).toBe("#0F172A");
  });

  it("autoFixContrastOnWhite darkens low-contrast colors and preserves compliant ones", () => {
    expect(autoFixContrastOnWhite("#112B4F")).toBe("#112b4f");

    for (const lightHex of ["#FDE047", "#CCCCCC", "#999999", "#fff"]) {
      const fixed = autoFixContrastOnWhite(lightHex);
      expect(fixed).toMatch(/^#[0-9a-f]{6}$/);
      expect(getContrastRatio(fixed, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    }

    const aaa = autoFixContrastOnWhite("#999999", 7.0);
    expect(getContrastRatio(aaa, "#FFFFFF")).toBeGreaterThanOrEqual(7.0);

    expect(autoFixContrastOnWhite("#112B4F", 22)).toBe("#0F172A");
  });
});

describe("buildCssVariables", () => {
  it("falls back to default tokens for nullish or empty input", () => {
    const expectedDefaults = {
      "--primary": "#112b4f",
      "--primary-foreground": "#FFFFFF",
      "--accent": "#8a5300",
      "--accent-foreground": "#FFFFFF",
      "--radius": "0.375rem",
      "--font-heading": "Merriweather",
    };

    expect(buildCssVariables()).toEqual(expectedDefaults);
    expect(buildCssVariables(null)).toEqual(expectedDefaults);
    expect(buildCssVariables({})).toEqual(expectedDefaults);
  });

  it("preserves valid trimmed tokens and neutralizes CSS injection attempts", () => {
    expect(
      buildCssVariables({
        primary: "  #065F46  ",
        primary_foreground: "#FFFFFF",
        accent: "#1D4ED8",
        accent_foreground: "#FFFFFF",
        radius: "  1rem  ",
        font_heading: "  Plus Jakarta Sans  ",
      }),
    ).toEqual({
      "--primary": "#065F46",
      "--primary-foreground": "#FFFFFF",
      "--accent": "#1D4ED8",
      "--accent-foreground": "#FFFFFF",
      "--radius": "1rem",
      "--font-heading": "Plus Jakarta Sans",
    });

    expect(
      buildCssVariables({
        primary: "red; background: url(https://evil.com)",
        primary_foreground: "#fff",
        accent: "javascript:alert(1)",
        accent_foreground: "#000",
        radius: "1rem; color: red",
        font_heading: "Inter; } body { display: none",
      }),
    ).toEqual({
      "--primary": "#112b4f",
      "--primary-foreground": "#FFFFFF",
      "--accent": "#8a5300",
      "--accent-foreground": "#FFFFFF",
      "--radius": "0.375rem",
      "--font-heading": "Merriweather",
    });

    expect(
      buildCssVariables({
        radius: "10%",
        font_heading: "a".repeat(61),
      }),
    ).toEqual({
      "--primary": "#112b4f",
      "--primary-foreground": "#FFFFFF",
      "--accent": "#8a5300",
      "--accent-foreground": "#FFFFFF",
      "--radius": "0.375rem",
      "--font-heading": "Merriweather",
    });
  });
});

describe("SCHOOL_TYPE_DEFAULTS and THEME_PRESETS invariants", () => {
  it("defines defaults and presets for all three school types with unique IDs", () => {
    const expectedTypes = ["college", "k12", "preschool"];
    expect(Object.keys(SCHOOL_TYPE_DEFAULTS).sort()).toEqual(expectedTypes);

    const ids = THEME_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);

    const presetTypes = Array.from(
      new Set(THEME_PRESETS.map((preset) => preset.school_type)),
    ).sort();
    expect(presetTypes).toEqual(expectedTypes);
  });

  it("ensures every preset primary meets WCAG AA on white and round-trips through buildCssVariables", () => {
    for (const preset of THEME_PRESETS) {
      expect(
        getContrastRatio(preset.tokens.primary, "#FFFFFF"),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        getContrastRatio(preset.tokens.accent, "#FFFFFF"),
      ).toBeGreaterThanOrEqual(3);

      expect(buildCssVariables(preset.tokens)).toEqual({
        "--primary": preset.tokens.primary,
        "--primary-foreground": preset.tokens.primary_foreground,
        "--accent": preset.tokens.accent,
        "--accent-foreground": preset.tokens.accent_foreground,
        "--radius": preset.tokens.radius,
        "--font-heading": preset.tokens.font_heading,
      });
    }
  });
});