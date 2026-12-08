import type { EnabledModules, SchoolType } from "@/types/school";

export type SchoolModuleKey = keyof EnabledModules;

export const COMMON_MODULES: readonly SchoolModuleKey[] = [
  "admissionCrm",
  "programs",
  "faculty",
  "campusLife",
];

// Only truly toggleable optional modules in v1.0
export const OPTIONAL_MODULES: readonly SchoolModuleKey[] = [
  "achievements",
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
  if (moduleKey === "mandatoryDisclosure") return schoolType === "k12";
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
 * Common modules remain enabled across all institution types.
 * Mandatory Disclosure is locked ON for K-12 and OFF for Preschool/College.
 * Only optional modules (achievements, tcVerification) are toggleable per schoolType.
 */
export function sanitizeEnabledModules(
  schoolType: SchoolType,
  modules?: Partial<EnabledModules> | null,
): EnabledModules {
  const allowedOptional = new Set(
    INSTITUTION_CAPABILITIES[schoolType].allowedOptionalModules,
  );

  return {
    // Common v1.0 modules (always enabled)
    admissionCrm: true,
    programs: true,
    faculty: true,
    campusLife: true,
    // Mandatory for K-12, disabled for Preschool & College
    mandatoryDisclosure: schoolType === "k12",
    // Deferred / unused in v1.0
    videoGallery: false,
    // Toggleable optional modules
    achievements: allowedOptional.has("achievements")
      ? Boolean(modules?.achievements)
      : false,
    tcVerification: allowedOptional.has("tcVerification")
      ? Boolean(modules?.tcVerification)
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
