import type { EnabledModules, SchoolType } from "@/types/school";

export type SchoolModuleKey = keyof EnabledModules;

export const COMMON_MODULES: readonly SchoolModuleKey[] = [
  "admissionCrm",
  "programs",
  "faculty",
  "campusLife",
];

// Exactly 3 approved toggleable optional modules in v1.0
export const OPTIONAL_MODULES: readonly SchoolModuleKey[] = [
  "achievements",
  "mandatoryDisclosure",
  "tcVerification",
];

export interface InstitutionCapability {
  label: string;
  allowedOptionalModules: readonly SchoolModuleKey[];
  defaultEnabledModules: EnabledModules;
}

export const INSTITUTION_CAPABILITIES: Record<
  SchoolType,
  InstitutionCapability
> = {
  preschool: {
    label: "Preschool / Playschool",
    allowedOptionalModules: ["achievements"],
    defaultEnabledModules: {
      achievements: false,
      mandatoryDisclosure: false,
      tcVerification: false,
      videoGallery: false,
      admissionCrm: true,
      programs: true,
      faculty: true,
      campusLife: true,
    },
  },
  k12: {
    label: "K–12 School",
    allowedOptionalModules: [
      "achievements",
      "mandatoryDisclosure",
      "tcVerification",
    ],
    defaultEnabledModules: {
      achievements: true,
      mandatoryDisclosure: true,
      tcVerification: true,
      videoGallery: false,
      admissionCrm: true,
      programs: true,
      faculty: true,
      campusLife: true,
    },
  },
  college: {
    label: "College / Higher Education",
    allowedOptionalModules: ["achievements"],
    defaultEnabledModules: {
      achievements: true,
      mandatoryDisclosure: false,
      tcVerification: false,
      videoGallery: false,
      admissionCrm: true,
      programs: true,
      faculty: true,
      campusLife: true,
    },
  },
};

export function isModuleAllowedForType(
  schoolType: SchoolType,
  moduleKey: SchoolModuleKey,
): boolean {
  if (COMMON_MODULES.includes(moduleKey)) return true;
  return INSTITUTION_CAPABILITIES[schoolType].allowedOptionalModules.includes(
    moduleKey,
  );
}

export function getDefaultEnabledModules(
  schoolType: SchoolType,
): EnabledModules {
  return { ...INSTITUTION_CAPABILITIES[schoolType].defaultEnabledModules };
}

/**
 * - Common modules remain enabled across all institution types.
 * - Optional modules (achievements, mandatoryDisclosure, tcVerification) are
 *   toggleable only when permitted for the institution's schoolType.
 * - Unknown legacy keys (e.g. `marquee`) are stripped automatically.
 */
export function sanitizeEnabledModules(
  schoolType: SchoolType,
  modules?: Partial<EnabledModules> | null,
): EnabledModules {
  const capability = INSTITUTION_CAPABILITIES[schoolType];
  const allowedOptional = new Set(capability.allowedOptionalModules);
  const defaults = capability.defaultEnabledModules;

  return {
    // Common v1.0 modules (always enabled)
    admissionCrm: true,
    programs: true,
    faculty: true,
    campusLife: true,
    // Deferred in v1.0
    videoGallery: false,
    // Approved toggleable optional modules (fallback to type default if undefined)
    achievements: allowedOptional.has("achievements")
      ? Boolean(modules?.achievements ?? defaults.achievements)
      : false,
    mandatoryDisclosure: allowedOptional.has("mandatoryDisclosure")
      ? Boolean(modules?.mandatoryDisclosure ?? defaults.mandatoryDisclosure)
      : false,
    tcVerification: allowedOptional.has("tcVerification")
      ? Boolean(modules?.tcVerification ?? defaults.tcVerification)
      : false,
  };
}

export const MODULE_LABELS: Record<
  SchoolType,
  {
    programs: string;
    faculty: string;
    campusLife: string;
  }
> = {
  preschool: {
    programs: "Programmes",
    faculty: "Teachers",
    campusLife: "Daycare & Safety",
  },
  k12: {
    programs: "Classes & Fees",
    faculty: "Faculty",
    campusLife: "Campus & Info",
  },
  college: {
    programs: "Courses",
    faculty: "Faculty",
    campusLife: "Placements & NAAC",
  },
};

export interface SidebarLabels {
  desk: string;
  sections: string;
  admissions: string;
  website: string;
  office: string;
}

export const SIDEBAR_LABELS: Record<SchoolType, SidebarLabels> = {
  preschool: {
    desk: "Centre Desk",
    sections: "Campus & Admissions",
    admissions: "Admissions Desk",
    website: "Preschool Website",
    office: "Centre Office",
  },
  k12: {
    desk: "School Desk",
    sections: "Campus & Admissions",
    admissions: "Admissions Desk",
    website: "School Website",
    office: "School Office",
  },
  college: {
    desk: "Campus Desk",
    sections: "Admissions & Portal",
    admissions: "Admissions Cell",
    website: "College Portal",
    office: "Administration",
  },
};

export function isSchoolModuleActive(
  schoolType: SchoolType,
  enabledModules: Partial<EnabledModules> | null | undefined,
  mod: SchoolModuleKey,
): boolean {
  if (!isModuleAllowedForType(schoolType, mod)) return false;
  if (COMMON_MODULES.includes(mod)) return true;
  const fallback =
    INSTITUTION_CAPABILITIES[schoolType].defaultEnabledModules[mod];
  return Boolean(enabledModules?.[mod] ?? fallback);
}
