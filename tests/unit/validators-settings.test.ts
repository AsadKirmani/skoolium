import { describe, expect, it } from "vitest";

import {
  enabledModulesSchema,
  schoolSettingsFormSchema,
  schoolTimingsSchema,
  themeConfigSchema,
  themeTokensSchema,
  updateSchoolSettingsSchema,
} from "@/lib/validators/settings";

const VALID_THEME_TOKENS = {
  primary: "#112b4f",
  primary_foreground: "#FFFFFF",
  accent: "#8a5300",
  accent_foreground: "#FFFFFF",
  radius: "0.375rem",
  font_heading: "Plus Jakarta Sans",
};

const VALID_SETTINGS_PAYLOAD = {
  name: "Green Valley Public School",
  themeConfig: {
    school_type: "k12" as const,
    preset_id: "classic_crest",
    tokens: VALID_THEME_TOKENS,
  },
  enabledModules: {
    achievements: true,
    mandatoryDisclosure: true,
    tcVerification: true,
  },
};

// ==========================================
// 1. SETTINGS VALIDATORS
// ==========================================

describe("settings theme, module, and timing schemas", () => {
  it("validates themeTokensSchema and rejects invalid hex, length, font, or extra keys", () => {
    expect(themeTokensSchema.safeParse(VALID_THEME_TOKENS).success).toBe(true);
    expect(
      themeTokensSchema.safeParse({
        ...VALID_THEME_TOKENS,
        font_heading: "Inter-Tight",
      }).success,
    ).toBe(true);

    expect(
      themeTokensSchema.safeParse({ ...VALID_THEME_TOKENS, primary: "#fff" })
        .success,
    ).toBe(false);
    expect(
      themeTokensSchema.safeParse({ ...VALID_THEME_TOKENS, radius: "10%" })
        .success,
    ).toBe(false);
    expect(
      themeTokensSchema.safeParse({
        ...VALID_THEME_TOKENS,
        font_heading: "Merriweather; drop",
      }).success,
    ).toBe(false);
    expect(
      themeTokensSchema.safeParse({
        ...VALID_THEME_TOKENS,
        font_heading: "   ",
      }).success,
    ).toBe(false);
    expect(
      themeTokensSchema.safeParse({ ...VALID_THEME_TOKENS, extra: "x" })
        .success,
    ).toBe(false);
  });

  it("validates themeConfigSchema with optional school_type strictly", () => {
    expect(
      themeConfigSchema.safeParse({
        preset_id: "classic_crest",
        tokens: VALID_THEME_TOKENS,
      }).success,
    ).toBe(true);
    expect(
      themeConfigSchema.safeParse({
        school_type: "university",
        preset_id: "classic_crest",
        tokens: VALID_THEME_TOKENS,
      }).success,
    ).toBe(false);
    expect(
      themeConfigSchema.safeParse({
        preset_id: "   ",
        tokens: VALID_THEME_TOKENS,
      }).success,
    ).toBe(false);
  });

  it("applies defaults on enabledModulesSchema, requires optional flags, and rejects legacy keys", () => {
    const parsed = enabledModulesSchema.safeParse({
      achievements: true,
      mandatoryDisclosure: false,
      tcVerification: false,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.videoGallery).toBe(false);
      expect(parsed.data.admissionCrm).toBe(true);
      expect(parsed.data.programs).toBe(true);
      expect(parsed.data.faculty).toBe(true);
      expect(parsed.data.campusLife).toBe(true);
    }

    expect(
      enabledModulesSchema.safeParse({
        achievements: true,
        mandatoryDisclosure: true,
      }).success,
    ).toBe(false);
    expect(
      enabledModulesSchema.safeParse({
        achievements: true,
        mandatoryDisclosure: true,
        tcVerification: true,
        marquee: true,
      }).success,
    ).toBe(false);
  });

  it("validates schoolTimingsSchema strictly", () => {
    expect(schoolTimingsSchema.safeParse({}).success).toBe(true);
    expect(schoolTimingsSchema.safeParse({ summer: "" }).success).toBe(true);
    expect(
      schoolTimingsSchema.safeParse({ summer: "a".repeat(81) }).success,
    ).toBe(false);
    expect(schoolTimingsSchema.safeParse({ weekend: "Closed" }).success).toBe(
      false,
    );
  });
});

describe("updateSchoolSettingsSchema and schoolSettingsFormSchema", () => {
  it("applies defaults and normalizes blank/nullish contact fields to null", () => {
    const result = updateSchoolSettingsSchema.safeParse({
      ...VALID_SETTINGS_PAYLOAD,
      logoUrl: "   ",
      phone: "   ",
      email: "   ",
      whatsapp: "   ",
      address: "   ",
      announcementText: "   ",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.logoUrl).toBeNull();
      expect(result.data.phone).toBeNull();
      expect(result.data.email).toBeNull();
      expect(result.data.whatsapp).toBeNull();
      expect(result.data.address).toBeNull();
      expect(result.data.announcementText).toBeNull();
      expect(result.data.timings).toEqual({});
    }
  });

  it.each(["9876543210", "+91 98765 43210", "(0522) 234-5678"])(
    "accepts valid school phone %s",
    (phone) => {
      expect(
        updateSchoolSettingsSchema.safeParse({
          ...VALID_SETTINGS_PAYLOAD,
          phone,
        }).success,
      ).toBe(true);
    },
  );

  it.each(["abc", "12", "++++++++++", "9".repeat(26)])(
    "rejects invalid school phone %j",
    (phone) => {
      expect(
        updateSchoolSettingsSchema.safeParse({
          ...VALID_SETTINGS_PAYLOAD,
          phone,
        }).success,
      ).toBe(false);
    },
  );

  it("lowercases valid email and returns exact error on invalid email", () => {
    const valid = updateSchoolSettingsSchema.safeParse({
      ...VALID_SETTINGS_PAYLOAD,
      email: "  Principal@School.IN  ",
    });
    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data.email).toBe("principal@school.in");

    const invalid = updateSchoolSettingsSchema.safeParse({
      ...VALID_SETTINGS_PAYLOAD,
      email: "not-an-email",
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.error.issues[0]?.message).toBe(
        "Enter a valid email address",
      );
    }
  });

  it("enforces 10+ digit WhatsApp numbers and rejects unsafe map/logo URLs", () => {
    expect(
      updateSchoolSettingsSchema.safeParse({
        ...VALID_SETTINGS_PAYLOAD,
        whatsapp: "98765432",
      }).success,
    ).toBe(false);
    expect(
      updateSchoolSettingsSchema.safeParse({
        ...VALID_SETTINGS_PAYLOAD,
        whatsapp: "987654321",
      }).success,
    ).toBe(false);
    expect(
      updateSchoolSettingsSchema.safeParse({
        ...VALID_SETTINGS_PAYLOAD,
        mapEmbedUrl: "https://evil.com/maps",
      }).success,
    ).toBe(false);
    expect(
      updateSchoolSettingsSchema.safeParse({
        ...VALID_SETTINGS_PAYLOAD,
        logoUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("keeps schoolSettingsFormSchema strict to picked branding/contact fields", () => {
    expect(
      schoolSettingsFormSchema.safeParse({
        name: "Green Valley Public School",
      }).success,
    ).toBe(true);
    expect(
      schoolSettingsFormSchema.safeParse({
        name: "Green Valley Public School",
        themeConfig: VALID_SETTINGS_PAYLOAD.themeConfig,
      }).success,
    ).toBe(false);
    expect(
      schoolSettingsFormSchema.safeParse({
        name: "Green Valley Public School",
        enabledModules: VALID_SETTINGS_PAYLOAD.enabledModules,
      }).success,
    ).toBe(false);
  });
});
