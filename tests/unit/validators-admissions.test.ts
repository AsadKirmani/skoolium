import { describe, expect, it } from "vitest";
import type { SchoolType } from "@/types/school";
import {
  admissionStageSchema,
  createAdminEnquirySchema,
  createEnquiryLogSchema,
  ENQUIRY_SOURCES,
  enquiryDetailsSchema,
  enquiryLogFormSchema,
  MANUAL_LOG_ACTIONS,
  parseEnquiryMetadata,
  publicEnquirySchema,
} from "@/lib/validators/admissions";

// ==========================================
// 3. ADMISSIONS VALIDATORS
// ==========================================

describe("parseEnquiryMetadata and enquiryDetailsSchema", () => {
  it.each<SchoolType>(["preschool", "k12", "college"])(
    "returns empty object for null/undefined metadata on %s",
    (schoolType) => {
      for (const raw of [null, undefined]) {
        const result = parseEnquiryMetadata(schoolType, raw);
        expect(result.success).toBe(true);
        if (result.success) expect(result.data).toEqual({});
      }
    },
  );

  it.each<unknown>(["string", 123, []])(
    "rejects non-object metadata %j",
    (raw) => {
      expect(parseEnquiryMetadata("k12", raw).success).toBe(false);
    },
  );

  it("fails closed for invalid runtime schoolType even on null or primitive raw input", () => {
    for (const raw of [{}, null, "string"]) {
      const result = parseEnquiryMetadata("university" as SchoolType, raw);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe("Invalid school type");
      }
    }
  });

  it("rejects cross-type metadata keys", () => {
    expect(
      parseEnquiryMetadata("k12", { childDob: "2022-05-14" }).success,
    ).toBe(false);
    expect(
      parseEnquiryMetadata("preschool", { previousSchool: "DPS" }).success,
    ).toBe(false);
    expect(
      parseEnquiryMetadata("college", { trialClassRequested: true }).success,
    ).toBe(false);
  });

  it("aligns blank/whitespace childDob handling between parseEnquiryMetadata and enquiryDetailsSchema", () => {
    for (const blank of ["", "   "]) {
      const meta = parseEnquiryMetadata("preschool", { childDob: blank });
      expect(meta.success).toBe(true);
      if (meta.success) expect(meta.data).toEqual({ childDob: undefined });

      const details = enquiryDetailsSchema.safeParse({ childDob: blank });
      expect(details.success).toBe(true);
      if (details.success) expect(details.data.childDob).toBeUndefined();
    }

    const badDate = parseEnquiryMetadata("preschool", {
      childDob: "2026-02-29",
    });
    expect(badDate.success).toBe(false);
    if (!badDate.success) {
      expect(badDate.error.issues[0]?.message).toBe(
        "Enter a valid calendar date of birth",
      );
    }

    const badFormat = enquiryDetailsSchema.safeParse({
      childDob: "14-05-2022",
    });
    expect(badFormat.success).toBe(false);
    if (!badFormat.success) {
      expect(badFormat.error.issues[0]?.message).toBe(
        "Invalid date of birth (YYYY-MM-DD)",
      );
    }
  });

  it("trims valid college metadata fields", () => {
    const result = parseEnquiryMetadata("college", {
      lastQualification: "  Class XII  ",
      entranceScore: "  95%  ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        lastQualification: "Class XII",
        entranceScore: "95%",
      });
    }
  });
});

describe("publicEnquirySchema and createAdminEnquirySchema", () => {
  const baseEnquiry = {
    studentName: "Aarav Verma",
    parentName: "Rajesh Verma",
    phone: "9876543210",
    classApplyingFor: "Class I",
  };

  it("validates publicEnquirySchema including honeypot length bound and blank childDob details", () => {
    expect(
      publicEnquirySchema.safeParse({
        ...baseEnquiry,
        website: "a".repeat(1000),
        details: { childDob: "" },
      }).success,
    ).toBe(true);

    expect(
      publicEnquirySchema.safeParse({
        ...baseEnquiry,
        website: "a".repeat(1001),
      }).success,
    ).toBe(false);
    expect(
      publicEnquirySchema.safeParse({ ...baseEnquiry, phone: "12345678" })
        .success,
    ).toBe(false);
    expect(
      publicEnquirySchema.safeParse({
        ...baseEnquiry,
        notes: "a".repeat(501),
      }).success,
    ).toBe(false);
    expect(
      publicEnquirySchema.safeParse({ ...baseEnquiry, extra: 1 }).success,
    ).toBe(false);
  });

  it("defaults source to walk_in, accepts ENQUIRY_SOURCES, and normalizes nextFollowUpAt", () => {
    const defaultParsed = createAdminEnquirySchema.safeParse(baseEnquiry);
    expect(defaultParsed.success).toBe(true);
    if (defaultParsed.success) {
      expect(defaultParsed.data.source).toBe("walk_in");
      expect(defaultParsed.data.nextFollowUpAt).toBeNull();
    }

    for (const source of ENQUIRY_SOURCES) {
      expect(
        createAdminEnquirySchema.safeParse({ ...baseEnquiry, source }).success,
      ).toBe(true);
    }

    expect(
      createAdminEnquirySchema.safeParse({
        ...baseEnquiry,
        source: "instagram",
      }).success,
    ).toBe(false);
    expect(
      createAdminEnquirySchema.safeParse({
        ...baseEnquiry,
        nextFollowUpAt: "2026-02-29",
      }).success,
    ).toBe(false);

    const dated = createAdminEnquirySchema.safeParse({
      ...baseEnquiry,
      nextFollowUpAt: "2026-12-23",
    });
    expect(dated.success).toBe(true);
    if (dated.success) expect(dated.data.nextFollowUpAt).toBe("2026-12-23");
  });
});

describe("admissionStageSchema and enquiry log schemas", () => {
  it("applies defaults and validates stage name length strictly", () => {
    const parsed = admissionStageSchema.safeParse({ name: "Campus Visit" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.isAdmitted).toBe(false);
      expect(parsed.data.isTerminal).toBe(false);
    }

    expect(admissionStageSchema.safeParse({ name: "A" }).success).toBe(false);
    expect(
      admissionStageSchema.safeParse({ name: "a".repeat(60) }).success,
    ).toBe(true);
    expect(
      admissionStageSchema.safeParse({ name: "a".repeat(61) }).success,
    ).toBe(false);
    expect(
      admissionStageSchema.safeParse({ name: "New", extra: true }).success,
    ).toBe(false);
  });

  it("handles createEnquiryLogSchema actions, remark bounds, and ISO nextFollowUpAt", () => {
    const omitted = createEnquiryLogSchema.safeParse({
      remark: "Called parent",
    });
    expect(omitted.success).toBe(true);
    if (omitted.success) {
      expect(omitted.data.action).toBe("note");
      expect(omitted.data.nextFollowUpAt).toBeNull();
    }

    for (const action of MANUAL_LOG_ACTIONS) {
      expect(
        createEnquiryLogSchema.safeParse({ action, remark: "Follow up logged" })
          .success,
      ).toBe(true);
    }

    for (const blank of ["", "   ", null, undefined]) {
      const parsed = createEnquiryLogSchema.safeParse({
        remark: "Called parent",
        nextFollowUpAt: blank,
      });
      expect(parsed.success).toBe(true);
      if (parsed.success) expect(parsed.data.nextFollowUpAt).toBeNull();
    }

    const withIso = createEnquiryLogSchema.safeParse({
      action: "follow_up",
      remark: "Schedule visit",
      nextFollowUpAt: "2026-12-25T10:30:00.000Z",
    });
    expect(withIso.success).toBe(true);
    if (withIso.success) {
      expect(withIso.data.nextFollowUpAt).toBeInstanceOf(Date);
      expect(withIso.data.nextFollowUpAt?.toISOString()).toBe(
        "2026-12-25T10:30:00.000Z",
      );
    }

    for (const badDate of ["2026-02-31", "2026-12-25T10:30:00"]) {
      const parsed = createEnquiryLogSchema.safeParse({
        remark: "Schedule visit",
        nextFollowUpAt: badDate,
      });
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        expect(parsed.error.issues[0]?.message).toBe(
          "Invalid date format. Use ISO-8601 date/time.",
        );
      }
    }

    expect(createEnquiryLogSchema.safeParse({ remark: "x" }).success).toBe(
      false,
    );
    expect(
      createEnquiryLogSchema.safeParse({ remark: "a".repeat(1001) }).success,
    ).toBe(false);
  });

  it("handles enquiryLogFormSchema default action and rejects follow_up", () => {
    const parsed = enquiryLogFormSchema.safeParse({
      remark: "Called parent",
      nextFollowUpDate: "   ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.action).toBe("call");
      expect(parsed.data.nextFollowUpDate).toBeNull();
    }

    expect(
      enquiryLogFormSchema.safeParse({
        action: "follow_up",
        remark: "Called parent",
      }).success,
    ).toBe(false);
  });
});