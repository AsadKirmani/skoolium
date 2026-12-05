import type { EnabledModules, SchoolType } from "@/types/school";

export type SchoolModuleKey = keyof EnabledModules;

export interface InstitutionCapability {
  label: string;
  allowedModules: readonly SchoolModuleKey[];
  defaultEnabledModules: EnabledModules;
}

export const INSTITUTION_CAPABILITIES: Record<
  SchoolType,
  InstitutionCapability
> = {
  preschool: {
    label: "Preschool / Playschool",
    allowedModules: ["marquee", "videoGallery", "admissionCrm"],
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
    allowedModules: [
      "marquee",
      "achievements",
      "mandatoryDisclosure",
      "tcVerification",
      "videoGallery",
      "admissionCrm",
      "programs",
      "faculty",
      "campusLife",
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
    allowedModules: ["marquee", "achievements", "videoGallery", "admissionCrm"],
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
  return INSTITUTION_CAPABILITIES[schoolType].allowedModules.includes(
    moduleKey,
  );
}

export function getDefaultEnabledModules(
  schoolType: SchoolType,
): EnabledModules {
  return { ...INSTITUTION_CAPABILITIES[schoolType].defaultEnabledModules };
}

/**
 * Forces any module not allowed for this `schoolType` to `false`.
 * Use this on server writes (onboarding + settings PATCH) so clients
 * can never enable restricted modules via crafted payloads.
 */
export function sanitizeEnabledModules(
  schoolType: SchoolType,
  modules: EnabledModules,
): EnabledModules {
  const allowed = new Set(INSTITUTION_CAPABILITIES[schoolType].allowedModules);

  return {
    marquee: allowed.has("marquee") ? Boolean(modules.marquee) : false,
    achievements: allowed.has("achievements")
      ? Boolean(modules.achievements)
      : false,
    mandatoryDisclosure: allowed.has("mandatoryDisclosure")
      ? Boolean(modules.mandatoryDisclosure)
      : false,
    tcVerification: allowed.has("tcVerification")
      ? Boolean(modules.tcVerification)
      : false,
    videoGallery: allowed.has("videoGallery")
      ? Boolean(modules.videoGallery)
      : false,
    admissionCrm: allowed.has("admissionCrm")
      ? Boolean(modules.admissionCrm)
      : false,
    programs: allowed.has("programs") ? Boolean(modules.programs) : false,
    faculty: allowed.has("faculty") ? Boolean(modules.faculty) : false,
    campusLife: allowed.has("campusLife") ? Boolean(modules.campusLife) : false,
  };
}
