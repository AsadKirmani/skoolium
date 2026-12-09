import {
  getReadableForeground,
  type SchoolType,
  type TenantThemeConfig,
} from "@/lib/theme-tokens";
import type { OptionalModuleMeta } from "./types";

const DEFAULT_THEME: TenantThemeConfig = {
  school_type: "k12",
  preset_id: "classic_navy",
  tokens: {
    primary: "#112b4f",
    primary_foreground: "#FFFFFF",
    accent: "#92400e",
    accent_foreground: "#FFFFFF",
    radius: "0.375rem",
    font_heading: "Merriweather",
  },
};

export const OPTIONAL_MODULES_LIST: readonly OptionalModuleMeta[] = [
  {
    key: "achievements",
    title: "Toppers & Achievements",
    subtitle: "Show student toppers and award highlights on your website",
  },
  {
    key: "mandatoryDisclosure",
    title: "Mandatory Public Disclosure",
    subtitle: "Publish CBSE Appendix IX compliance info and statutory documents",
  },
  {
    key: "tcVerification",
    title: "TC Verification",
    subtitle:
      "Allow parents and schools to verify Transfer Certificates online",
  },
];

export function isSafeGoogleMapPreviewUrl(raw: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return false;
    if (
      parsed.hostname === "www.google.com" &&
      parsed.pathname.startsWith("/maps/embed")
    ) {
      return true;
    }
    if (
      parsed.hostname === "maps.google.com" &&
      parsed.pathname.startsWith("/maps")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function normalizeTheme(
  raw: unknown,
  lockedType: SchoolType = "k12",
): TenantThemeConfig {
  const defaultRadius = lockedType === "preschool" ? "1rem" : "0.375rem";

  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (obj.tokens && typeof obj.tokens === "object") {
      const tok = obj.tokens as Record<string, unknown>;
      const primary = typeof tok.primary === "string" ? tok.primary : "#112b4f";
      const accent = typeof tok.accent === "string" ? tok.accent : "#92400e";

      return {
        school_type: lockedType,
        preset_id: typeof obj.preset_id === "string" ? obj.preset_id : "custom",
        tokens: {
          primary,
          primary_foreground:
            typeof tok.primary_foreground === "string"
              ? tok.primary_foreground
              : getReadableForeground(primary),
          accent,
          accent_foreground:
            typeof tok.accent_foreground === "string"
              ? tok.accent_foreground
              : getReadableForeground(accent),
          radius: typeof tok.radius === "string" ? tok.radius : defaultRadius,
          font_heading:
            typeof tok.font_heading === "string"
              ? tok.font_heading
              : "Merriweather",
        },
      };
    }

    if (typeof obj.primary === "string") {
      const primary = obj.primary;
      const accent = typeof obj.accent === "string" ? obj.accent : "#92400e";
      return {
        school_type: lockedType,
        preset_id: "custom",
        tokens: {
          primary,
          primary_foreground: getReadableForeground(primary),
          accent,
          accent_foreground: getReadableForeground(accent),
          radius: defaultRadius,
          font_heading:
            typeof obj.fontHeading === "string"
              ? obj.fontHeading
              : "Merriweather",
        },
      };
    }
  }

  return {
    ...DEFAULT_THEME,
    school_type: lockedType,
    tokens: {
      ...DEFAULT_THEME.tokens,
      radius: defaultRadius,
    },
  };
}