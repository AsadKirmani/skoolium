import { z } from "zod";
import {
  schoolTypeSchema,
  themeTokensSchema,
  themeConfigSchema,
  enabledModulesSchema,
  schoolTimingsSchema,
  disclosureInfoSchema,
  institutionContentSchema
} from "@/lib/validators";

export type SchoolType = z.infer<typeof schoolTypeSchema>;
export type ThemeTokens = z.infer<typeof themeTokensSchema>;
export type TenantThemeConfig = z.infer<typeof themeConfigSchema>;
export type EnabledModules = z.infer<typeof enabledModulesSchema>;
export type SchoolTimings = z.infer<typeof schoolTimingsSchema>;
export type MandatoryDisclosureInfo = z.infer<typeof disclosureInfoSchema>;
export type InstitutionContent = z.infer<typeof institutionContentSchema>;