import { describe, expect, it } from "vitest";
import type { EnabledModules, SchoolType } from "@/types/school";
import {
  COMMON_MODULES,
  getDefaultEnabledModules,
  INSTITUTION_CAPABILITIES,
  isModuleAllowedForType,
  isSchoolModuleActive,
  MODULE_LABELS,
  OPTIONAL_MODULES,
  sanitizeEnabledModules,
  SIDEBAR_LABELS,
  type SchoolModuleKey,
} from "@/lib/institution-capabilities";

const ALL_SCHOOL_TYPES: SchoolType[] = ["preschool", "k12", "college"];

const EXPECTED_DEFAULTS: Array<[SchoolType, EnabledModules]> = [
  [
    "preschool",
    {
      achievements: false,
      mandatoryDisclosure: false,
      tcVerification: false,
      videoGallery: false,
      admissionCrm: true,
      programs: true,
      faculty: true,
      campusLife: true,
    },
  ],
  [
    "k12",
    {
      achievements: true,
      mandatoryDisclosure: true,
      tcVerification: true,
      videoGallery: false,
      admissionCrm: true,
      programs: true,
      faculty: true,
      campusLife: true,
    },
  ],
  [
    "college",
    {
      achievements: true,
      mandatoryDisclosure: false,
      tcVerification: false,
      videoGallery: false,
      admissionCrm: true,
      programs: true,
      faculty: true,
      campusLife: true,
    },
  ],
];

const COMMON_TYPE_CASES: Array<[SchoolType, SchoolModuleKey]> =
  ALL_SCHOOL_TYPES.flatMap((schoolType) =>
    COMMON_MODULES.map((mod): [SchoolType, SchoolModuleKey] => [
      schoolType,
      mod,
    ]),
  );

describe("getDefaultEnabledModules", () => {
  it.each(EXPECTED_DEFAULTS)(
    "returns the expected default module flags for %s",
    (schoolType, expected) => {
      expect(getDefaultEnabledModules(schoolType)).toEqual(expected);
    },
  );

  it("returns a fresh copy so mutating it does not change source defaults", () => {
    const copy = getDefaultEnabledModules("k12");
    copy.achievements = false;

    expect(
      INSTITUTION_CAPABILITIES.k12.defaultEnabledModules.achievements,
    ).toBe(true);
  });
});

describe("isModuleAllowedForType", () => {
  it.each(COMMON_TYPE_CASES)(
    "allows common module %s.%s",
    (schoolType, mod) => {
      expect(isModuleAllowedForType(schoolType, mod)).toBe(true);
    },
  );

  it.each(ALL_SCHOOL_TYPES)(
    "denies deferred videoGallery and unknown legacy keys for %s",
    (schoolType) => {
      expect(isModuleAllowedForType(schoolType, "videoGallery")).toBe(false);
      expect(
        isModuleAllowedForType(schoolType, "marquee" as SchoolModuleKey),
      ).toBe(false);
    },
  );

  it.each<[SchoolType, SchoolModuleKey, boolean]>([
    ["preschool", "achievements", true],
    ["preschool", "mandatoryDisclosure", false],
    ["preschool", "tcVerification", false],
    ["k12", "achievements", true],
    ["k12", "mandatoryDisclosure", true],
    ["k12", "tcVerification", true],
    ["college", "achievements", true],
    ["college", "mandatoryDisclosure", false],
    ["college", "tcVerification", false],
  ])(
    "evaluates optional module permission for %s.%s as %s",
    (schoolType, mod, expected) => {
      expect(isModuleAllowedForType(schoolType, mod)).toBe(expected);
    },
  );
});

describe("sanitizeEnabledModules", () => {
  it.each(ALL_SCHOOL_TYPES)(
    "keeps all common modules enabled for %s even when raw input sets them to false",
    (schoolType) => {
      const result = sanitizeEnabledModules(schoolType, {
        admissionCrm: false,
        programs: false,
        faculty: false,
        campusLife: false,
      });

      for (const mod of COMMON_MODULES) {
        expect(result[mod]).toBe(true);
      }
    },
  );

  it.each(ALL_SCHOOL_TYPES)(
    "forces deferred videoGallery to false for %s even when raw input sets it to true",
    (schoolType) => {
      const result = sanitizeEnabledModules(schoolType, { videoGallery: true });
      expect(result.videoGallery).toBe(false);
    },
  );

  it.each<SchoolType>(["preschool", "college"])(
    "blocks disallowed optional modules for %s even when raw input passes true",
    (schoolType) => {
      const result = sanitizeEnabledModules(schoolType, {
        mandatoryDisclosure: true,
        tcVerification: true,
      });

      expect(result.mandatoryDisclosure).toBe(false);
      expect(result.tcVerification).toBe(false);
    },
  );

  it("preserves explicit false overrides on allowed k12 optional modules", () => {
    const result = sanitizeEnabledModules("k12", {
      achievements: false,
      mandatoryDisclosure: false,
      tcVerification: false,
    });

    expect(result.achievements).toBe(false);
    expect(result.mandatoryDisclosure).toBe(false);
    expect(result.tcVerification).toBe(false);
  });

  it("preserves explicit true override on preschool achievements", () => {
    const result = sanitizeEnabledModules("preschool", { achievements: true });
    expect(result.achievements).toBe(true);
  });

  it.each(ALL_SCHOOL_TYPES)(
    "falls back to type defaults for %s when input is undefined or null",
    (schoolType) => {
      const expected = getDefaultEnabledModules(schoolType);
      expect(sanitizeEnabledModules(schoolType, undefined)).toEqual(expected);
      expect(sanitizeEnabledModules(schoolType, null)).toEqual(expected);
    },
  );

  it("strips unknown legacy keys such as marquee", () => {
    const dirty = {
      achievements: true,
      marquee: true,
    } as Partial<EnabledModules>;

    const result = sanitizeEnabledModules("k12", dirty);

    expect("marquee" in result).toBe(false);
    expect(result.achievements).toBe(true);
  });
});

describe("isSchoolModuleActive", () => {
  it.each(COMMON_TYPE_CASES)(
    "keeps common module %s.%s active even when raw enabledModules sets it to false",
    (schoolType, mod) => {
      const raw: Partial<EnabledModules> = { [mod]: false };
      expect(isSchoolModuleActive(schoolType, raw, mod)).toBe(true);
    },
  );

  it.each(ALL_SCHOOL_TYPES)(
    "returns false for deferred videoGallery on %s even when raw input sets it to true",
    (schoolType) => {
      expect(
        isSchoolModuleActive(
          schoolType,
          { videoGallery: true },
          "videoGallery",
        ),
      ).toBe(false);
    },
  );

  it.each<[SchoolType, SchoolModuleKey]>([
    ["preschool", "mandatoryDisclosure"],
    ["preschool", "tcVerification"],
    ["college", "mandatoryDisclosure"],
    ["college", "tcVerification"],
  ])(
    "returns false for disallowed module %s.%s even when raw input sets it to true",
    (schoolType, mod) => {
      const raw: Partial<EnabledModules> = { [mod]: true };
      expect(isSchoolModuleActive(schoolType, raw, mod)).toBe(false);
    },
  );

  it.each<[SchoolType, SchoolModuleKey, boolean]>([
    ["preschool", "achievements", false],
    ["preschool", "mandatoryDisclosure", false],
    ["preschool", "tcVerification", false],
    ["k12", "achievements", true],
    ["k12", "mandatoryDisclosure", true],
    ["k12", "tcVerification", true],
    ["college", "achievements", true],
    ["college", "mandatoryDisclosure", false],
    ["college", "tcVerification", false],
  ])(
    "falls back to type default for %s.%s when enabledModules is nullish",
    (schoolType, mod, expected) => {
      expect(isSchoolModuleActive(schoolType, undefined, mod)).toBe(expected);
      expect(isSchoolModuleActive(schoolType, null, mod)).toBe(expected);
    },
  );

  it.each<[SchoolType, SchoolModuleKey]>([
    ["k12", "achievements"],
    ["k12", "mandatoryDisclosure"],
    ["k12", "tcVerification"],
    ["college", "achievements"],
  ])(
    "respects explicit false for allowed optional module %s.%s",
    (schoolType, mod) => {
      const raw: Partial<EnabledModules> = { [mod]: false };
      expect(isSchoolModuleActive(schoolType, raw, mod)).toBe(false);
    },
  );

  it("respects explicit true for allowed preschool achievements", () => {
    expect(
      isSchoolModuleActive("preschool", { achievements: true }, "achievements"),
    ).toBe(true);
  });

  it("matches sanitizeEnabledModules output for every module key and school type", () => {
    const dirtyRaw = {
      admissionCrm: false,
      programs: false,
      faculty: false,
      campusLife: false,
      videoGallery: true,
      achievements: false,
      mandatoryDisclosure: true,
      tcVerification: true,
    } satisfies Partial<EnabledModules>;

    const allKeys = Object.keys(dirtyRaw) as SchoolModuleKey[];

    for (const schoolType of ALL_SCHOOL_TYPES) {
      const sanitized = sanitizeEnabledModules(schoolType, dirtyRaw);
      for (const mod of allKeys) {
        expect(isSchoolModuleActive(schoolType, dirtyRaw, mod)).toBe(
          sanitized[mod],
        );
      }
    }
  });
});

describe("institution capabilities invariants", () => {
  it("defines capabilities and labels for all three school types", () => {
    const expectedKeys = ["college", "k12", "preschool"];

    expect(Object.keys(INSTITUTION_CAPABILITIES).sort()).toEqual(expectedKeys);
    expect(Object.keys(MODULE_LABELS).sort()).toEqual(expectedKeys);
    expect(Object.keys(SIDEBAR_LABELS).sort()).toEqual(expectedKeys);
  });

  it("keeps COMMON_MODULES and OPTIONAL_MODULES mutually exclusive", () => {
    const commonSet = new Set(COMMON_MODULES);
    for (const mod of OPTIONAL_MODULES) {
      expect(commonSet.has(mod)).toBe(false);
    }
  });

  it("lists only approved optional modules inside allowedOptionalModules", () => {
    const optionalSet = new Set(OPTIONAL_MODULES);
    for (const schoolType of ALL_SCHOOL_TYPES) {
      for (const mod of INSTITUTION_CAPABILITIES[schoolType]
        .allowedOptionalModules) {
        expect(optionalSet.has(mod)).toBe(true);
      }
    }
  });

  it("provides non-empty module and sidebar labels for every school type", () => {
    for (const schoolType of ALL_SCHOOL_TYPES) {
      for (const label of Object.values(MODULE_LABELS[schoolType])) {
        expect(label.trim().length).toBeGreaterThan(0);
      }
      for (const label of Object.values(SIDEBAR_LABELS[schoolType])) {
        expect(label.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
