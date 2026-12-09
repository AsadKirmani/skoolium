import type { SchoolType, TenantThemeConfig } from "@/lib/theme-tokens";

export type PreviewModeTab = "presets" | "custom";

export interface RadiusOption {
  label: string;
  value: string;
}

export interface ThemePreviewTabProps {
  value: TenantThemeConfig;
  onChange: (next: TenantThemeConfig) => void;
  schoolName?: string;
  schoolType: SchoolType;
}