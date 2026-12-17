import type { SchoolType, TenantThemeConfig } from "@/lib/theme-tokens";
import type { EnabledModules, SchoolTimings } from "@/types/school";

export type SettingsTab = "details" | "look";

export type OptionalModuleKey =
  | "achievements"
  | "mandatoryDisclosure"
  | "tcVerification";

export interface OptionalModuleMeta {
  key: OptionalModuleKey;
  title: string;
  subtitle: string;
}

export interface SchoolSettings {
  name: string;
  slug: string;
  customDomain?: string | null;
  logoUrl: string,
  schoolType: SchoolType;
  phone: string;
  email: string;
  whatsapp: string;
  address: string;
  mapEmbedUrl: string;
  announcementText: string;
  timings: SchoolTimings;
  themeConfig: TenantThemeConfig;
  enabledModules: EnabledModules;
}