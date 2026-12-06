import type { EnabledModules, SchoolType } from "@/types/school";

export type SchoolModuleKey = keyof EnabledModules;

export const COMMON_MODULES: readonly SchoolModuleKey[] = [
  "marquee",
  "admissionCrm",
  "programs",
  "faculty",
  "campusLife",
];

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
      marquee: true,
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
      marquee: true,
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
      marquee: true,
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
 * Common modules remain enabled across all institution types.
 * Only the 3 v1.0 optional modules are toggleable (and gated by schoolType).
 */
export function sanitizeEnabledModules(
  schoolType: SchoolType,
  modules: Partial<EnabledModules>,
): EnabledModules {
  const allowedOptional = new Set(
    INSTITUTION_CAPABILITIES[schoolType].allowedOptionalModules,
  );

  return {
    // Common v1.0 modules (always available)
    marquee: true,
    admissionCrm: true,
    programs: true,
    faculty: true,
    campusLife: true,
    // Deferred / unused in v1.0
    videoGallery: false,
    // Only 3 optional modules in v1.0
    achievements: allowedOptional.has("achievements")
      ? Boolean(modules.achievements)
      : false,
    mandatoryDisclosure: allowedOptional.has("mandatoryDisclosure")
      ? Boolean(modules.mandatoryDisclosure)
      : false,
    tcVerification: allowedOptional.has("tcVerification")
      ? Boolean(modules.tcVerification)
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