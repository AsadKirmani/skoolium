import { describe, expect, it } from "vitest";
import type { SchoolType } from "@/types/school";
import {
  calendarDateSchema,
  cssLengthSchema,
  deleteByIdSchema,
  dobSchema,
  googleMapsEmbedSchema,
  hexColorSchema,
  indianPhoneSchema,
  intField,
  isValidCalendarDate,
  optionalCalendarDateSchema,
  optionalIntField,
  optionalPostgresUrlSchema,
  optionalStorageKeyOrUrlSchema,
  optionalUrlSchema,
  optionalWhatsappSchema,
  postgresUrlSchema,
  safeUrlOrPathSchema,
} from "@/lib/validators/primitives";
import {
  aboutContentSchema,
  createAchievementSchema,
  createDisclosureDocSchema,
  createFacultySchema,
  createGalleryItemSchema,
  createNoticeSchema,
  createProgramSchema,
  createTcSchema,
  disclosureInfoSchema,
  institutionContentSchema,
  resultRowSchema,
  tcVerifySchema,
  toggleGalleryPublishSchema,
  toggleNoticePublishSchema,
  updateAboutSchema,
  updateAchievementSchema,
  updateDisclosureDocSchema,
  updateFacultySchema,
  updateGalleryItemSchema,
  updateNoticeSchema,
  updateProgramSchema,
  updateTcSchema,
  validateInstitutionContentForType,
} from "@/lib/validators/website";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

// ==========================================
// 1. PRIMITIVES — DATES & NUMBERS
// ==========================================

describe("calendar date primitives", () => {
  it.each(["2026-12-23", "2024-02-29", "1990-01-01", "2100-12-31"])(
    "isValidCalendarDate accepts valid date %s",
    (date) => {
      expect(isValidCalendarDate(date)).toBe(true);
    },
  );

  it.each([
    "2026-02-29",
    "2026-04-31",
    "2026-13-01",
    "1989-12-31",
    "2101-01-01",
    "23-12-2026",
    "2026/12/23",
  ])("isValidCalendarDate rejects invalid date %s", (date) => {
    expect(isValidCalendarDate(date)).toBe(false);
  });

  it("calendarDateSchema trims valid input and rejects invalid input", () => {
    const valid = calendarDateSchema.safeParse("  2026-12-23  ");
    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data).toBe("2026-12-23");

    expect(calendarDateSchema.safeParse("2026-02-29").success).toBe(false);
  });

  it.each(["", "   ", null, undefined])(
    "optionalCalendarDateSchema normalizes %j to null",
    (input) => {
      const result = optionalCalendarDateSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) expect(result.data).toBeNull();
    },
  );

  it("optionalCalendarDateSchema accepts valid date and rejects invalid date", () => {
    const valid = optionalCalendarDateSchema.safeParse("2026-12-23");
    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data).toBe("2026-12-23");

    expect(optionalCalendarDateSchema.safeParse("2026-02-29").success).toBe(
      false,
    );
  });

  it("dobSchema validates YYYY-MM-DD calendar dates", () => {
    expect(dobSchema.safeParse("2015-06-10").success).toBe(true);
    expect(dobSchema.safeParse("2026-02-29").success).toBe(false);
    expect(dobSchema.safeParse("10-06-2015").success).toBe(false);
  });
});

describe("integer field primitives", () => {
  const orderField = intField(0, 999, 0);
  const optCountField = optionalIntField(0, 100000);

  it.each<[unknown, number]>([
    [undefined, 0],
    ["", 0],
    ["   ", 0],
    ["42", 42],
    [0, 0],
    [999, 999],
  ])("intField parses %j as %d", (input, expected) => {
    const result = orderField.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe(expected);
  });

  it.each<unknown>([-1, 1000, 1.5, "abc", null])(
    "intField rejects invalid value %j",
    (input) => {
      expect(orderField.safeParse(input).success).toBe(false);
    },
  );

  it.each<[unknown, number | null | undefined]>([
    [undefined, undefined],
    [null, null],
    ["", null],
    ["   ", null],
    ["50", 50],
    [0, 0],
    [100000, 100000],
  ])("optionalIntField parses %j as %j", (input, expected) => {
    const result = optCountField.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe(expected);
  });

  it.each<unknown>([-1, 100001, "12.3", "abc"])(
    "optionalIntField rejects invalid value %j",
    (input) => {
      expect(optCountField.safeParse(input).success).toBe(false);
    },
  );
});

// ==========================================
// 2. PRIMITIVES — URLS, MAPS, PHONES & MISC
// ==========================================

describe("safeUrlOrPathSchema and optionalUrlSchema", () => {
  it.each<[string, string]>([
    ["https://example.com/doc.pdf", "https://example.com/doc.pdf"],
    ["  https://example.com/a.png  ", "https://example.com/a.png"],
    ["/docs/circular.pdf", "/docs/circular.pdf"],
  ])("safeUrlOrPathSchema accepts and trims %j", (input, expected) => {
    const result = safeUrlOrPathSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe(expected);
  });

  it.each([
    "",
    "http://example.com/a.pdf",
    "javascript:alert(1)",
    "data:text/html,hi",
    "//evil.com/x.png",
    "/\\evil.com",
    "https://example.com/\nfoo",
    `https://example.com/${"a".repeat(500)}`,
  ])("safeUrlOrPathSchema rejects unsafe input %j", (input) => {
    expect(safeUrlOrPathSchema.safeParse(input).success).toBe(false);
  });

  it.each(["", "   ", "\t\n ", null, undefined])(
    "optionalUrlSchema normalizes %j to null",
    (input) => {
      const result = optionalUrlSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) expect(result.data).toBeNull();
    },
  );

  it("optionalUrlSchema trims valid URLs and returns the exact error message on invalid input", () => {
    const valid = optionalUrlSchema.safeParse("  https://example.com/a.pdf  ");
    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data).toBe("https://example.com/a.pdf");

    const invalid = optionalUrlSchema.safeParse("javascript:alert(1)");
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.error.issues[0]?.message).toBe(
        "Must be a valid https:// URL or relative /path",
      );
    }
  });
});

describe("optionalStorageKeyOrUrlSchema", () => {
  it.each(["", "   ", null, undefined])(
    "normalizes empty/nullish input %j to null",
    (input) => {
      const result = optionalStorageKeyOrUrlSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) expect(result.data).toBeNull();
    },
  );

  it.each([
    "https://r2.example.com/tc/123.pdf",
    "/docs/tc-123.pdf",
    "tenants/550e8400-e29b-41d4-a716-446655440000/tc/11111111-1111-4111-8111-111111111111.pdf",
    "tc-001.pdf",
  ])("accepts valid reference %s", (input) => {
    const result = optionalStorageKeyOrUrlSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe(input);
  });

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "data:text/html,hi",
    "http://evil.com/tc.pdf",
    "file:///etc/passwd",
    "//evil.com/tc.pdf",
    "/\\evil.com/tc.pdf",
    "/docs/../secret.pdf",
    "/docs/%2e%2e/secret.pdf",
    "../etc/passwd",
    "tenants/../other/tc/a.pdf",
    "tenants/./tc/a.pdf",
    "tenants//tc/a.pdf",
    "tenants/a\\b.pdf",
    "tenants/a/b.pdf?x=1",
    "tenants/a/b.pdf\nfoo",
    `tenants/${"a".repeat(500)}.pdf`,
  ])("rejects unsafe or malformed reference %j", (input) => {
    expect(optionalStorageKeyOrUrlSchema.safeParse(input).success).toBe(false);
  });
});

describe("googleMapsEmbedSchema", () => {
  it.each([
    "",
    "https://maps.app.goo.gl/abc123",
    "https://goo.gl/maps/abc123",
    "https://www.google.com/maps/place/School/@18.52,73.85,15z",
    "https://maps.google.com/?q=School",
    '<iframe src="https://www.google.com/maps/embed?pb=123" width="600" height="450"></iframe>',
    "<iframe src='https://maps.google.com/maps?q=School&output=embed'></iframe>",
  ])("accepts valid maps link or iframe %j", (input) => {
    expect(googleMapsEmbedSchema.safeParse(input).success).toBe(true);
  });

  it.each([
    "https://evil-google.com/maps",
    "https://google.com.evil.com/maps",
    "http://maps.google.com/maps",
    "https://user:pass@maps.google.com/maps",
    "https://maps.app.goo.gl/",
    "https://goo.gl/notmaps",
    "https://www.google.com/url?q=https://evil.com",
    '<iframe title="no src"></iframe>',
    '<IFRAME title="no src"></IFRAME>',
    '<script src="https://www.google.com/maps/embed?pb=123"></script>',
    '<img src="https://www.google.com/maps/embed?pb=123">',
    '<iframe data-src="https://www.google.com/maps/embed?pb=123"></iframe>',
    '<iframe src="https://www.google.com/maps/embed?pb=123"></iframe><script>alert(1)</script>',
    '<iframe src="https://www.google.com/search?q=school"></iframe>',
    '<iframe src="https://www.google.com/maps/embed?pb=1" src="https://evil.com"></iframe>',
  ])("rejects invalid or spoofed maps input %j", (input) => {
    expect(googleMapsEmbedSchema.safeParse(input).success).toBe(false);
  });
});

describe("phone, formatting, db URL and id primitives", () => {
  it.each(["9876543210", "+91 98765 43210", "+91-98765-43210"])(
    "indianPhoneSchema accepts %s",
    (phone) => {
      expect(indianPhoneSchema.safeParse(phone).success).toBe(true);
    },
  );

  it.each(["12345", "++++++++++", "98765abcde", "+91  98765 43210"])(
    "indianPhoneSchema rejects %s",
    (phone) => {
      expect(indianPhoneSchema.safeParse(phone).success).toBe(false);
    },
  );

  it.each(["", "   ", "\t\n ", null, undefined])(
    "optionalWhatsappSchema normalizes %j to null",
    (input) => {
      const result = optionalWhatsappSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) expect(result.data).toBeNull();
    },
  );

  it("optionalWhatsappSchema accepts trimmed 10-15 digit numbers and rejects shorter ones", () => {
    expect(optionalWhatsappSchema.safeParse("9876543210").success).toBe(true);

    const trimmed = optionalWhatsappSchema.safeParse("  +91 98765 43210  ");
    expect(trimmed.success).toBe(true);
    if (trimmed.success) expect(trimmed.data).toBe("+91 98765 43210");

    for (const bad of [
      "98765432",
      "987654321",
      "12345",
      "++++++++++",
      "9876543210123456",
    ]) {
      const result = optionalWhatsappSchema.safeParse(bad);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe(
          "Enter a valid 10-digit WhatsApp number",
        );
      }
    }
  });

  it("validates hexColorSchema and cssLengthSchema", () => {
    expect(hexColorSchema.safeParse("#112b4f").success).toBe(true);
    expect(hexColorSchema.safeParse("#FFFFFF").success).toBe(true);
    expect(hexColorSchema.safeParse("#fff").success).toBe(false);
    expect(hexColorSchema.safeParse("#112b4g").success).toBe(false);

    expect(cssLengthSchema.safeParse("0.375rem").success).toBe(true);
    expect(cssLengthSchema.safeParse("16px").success).toBe(true);
    expect(cssLengthSchema.safeParse("10%").success).toBe(false);
    expect(cssLengthSchema.safeParse("-1rem").success).toBe(false);
  });

  it("validates postgresUrlSchema and optionalPostgresUrlSchema", () => {
    expect(
      postgresUrlSchema.safeParse("postgresql://user:pass@localhost:5432/db")
        .success,
    ).toBe(true);
    expect(postgresUrlSchema.safeParse("postgres://u:p@h/db").success).toBe(
      true,
    );
    expect(postgresUrlSchema.safeParse("mysql://u:p@h/db").success).toBe(false);
    expect(postgresUrlSchema.safeParse("").success).toBe(false);

    expect(optionalPostgresUrlSchema.safeParse("").success).toBe(true);
    expect(
      optionalPostgresUrlSchema.safeParse("mysql://u:p@h/db").success,
    ).toBe(false);
  });

  it("deleteByIdSchema enforces UUID and rejects extra keys", () => {
    expect(deleteByIdSchema.safeParse({ id: VALID_UUID }).success).toBe(true);
    expect(deleteByIdSchema.safeParse({ id: "bad-id" }).success).toBe(false);
    expect(
      deleteByIdSchema.safeParse({ id: VALID_UUID, extra: true }).success,
    ).toBe(false);
  });
});

// ==========================================
// 3. NOTICES, GALLERY & ACHIEVEMENTS
// ==========================================

describe("notices schemas", () => {
  it("applies defaults and rejects unknown keys on createNoticeSchema", () => {
    const valid = createNoticeSchema.safeParse({
      title: "Exam Notice",
      noticeDate: "2026-12-23",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.category).toBe("General");
      expect(valid.data.isPublished).toBe(false);
    }

    expect(
      createNoticeSchema.safeParse({
        title: "Exam Notice",
        noticeDate: "2026-12-23",
        foo: 1,
      }).success,
    ).toBe(false);
  });

  it("keeps omitted fields undefined and rejects empty update payloads", () => {
    const partial = updateNoticeSchema.safeParse({
      id: VALID_UUID,
      isPublished: true,
    });
    expect(partial.success).toBe(true);
    if (partial.success) {
      expect(partial.data.category).toBeUndefined();
      expect(partial.data.attachmentUrl).toBeUndefined();
    }

    const empty = updateNoticeSchema.safeParse({ id: VALID_UUID });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues[0]?.message).toBe(
        "Provide at least one field to update",
      );
    }
  });

  it("validates toggleNoticePublishSchema strictly", () => {
    expect(
      toggleNoticePublishSchema.safeParse({ id: VALID_UUID, isPublished: true })
        .success,
    ).toBe(true);
    expect(
      toggleNoticePublishSchema.safeParse({
        id: VALID_UUID,
        isPublished: true,
        title: "x",
      }).success,
    ).toBe(false);
  });
});

describe("gallery schemas", () => {
  it("applies defaults and normalizes blank eventDate to null", () => {
    const result = createGalleryItemSchema.safeParse({
      title: "Sports Day",
      eventDate: "   ",
      imageUrl: "/gallery/sports.jpg",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.category).toBe("Events");
      expect(result.data.isPublished).toBe(false);
      expect(result.data.eventDate).toBeNull();
    }
  });

  it("returns distinct error messages for empty vs unsafe imageUrl", () => {
    const empty = createGalleryItemSchema.safeParse({
      title: "Sports Day",
      imageUrl: "   ",
    });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues[0]?.message).toBe("Upload a photo");
    }

    const unsafe = createGalleryItemSchema.safeParse({
      title: "Sports Day",
      imageUrl: "javascript:alert(1)",
    });
    expect(unsafe.success).toBe(false);
    if (!unsafe.success) {
      expect(unsafe.error.issues[0]?.message).toBe(
        "Must be a valid https:// URL or relative /path",
      );
    }
  });

  it("rejects empty updateGalleryItemSchema payloads and enforces toggle schema", () => {
    const empty = updateGalleryItemSchema.safeParse({ id: VALID_UUID });
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues[0]?.message).toBe(
        "Provide at least one field to update",
      );
    }

    expect(
      toggleGalleryPublishSchema.safeParse({
        id: VALID_UUID,
        isPublished: false,
      }).success,
    ).toBe(true);
  });
});

describe("achievement schemas", () => {
  it("applies defaults and returns exact max-length error for rankBadge", () => {
    const valid = createAchievementSchema.safeParse({
      groupLabel: "Class X Toppers",
      session: "2025-26",
      studentName: "Aarav Sharma",
      scoreOrTitle: "98.4%",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.displayOrder).toBe(0);
      expect(valid.data.isPublished).toBe(false);
    }

    const longBadge = createAchievementSchema.safeParse({
      groupLabel: "Class X Toppers",
      session: "2025-26",
      studentName: "Aarav Sharma",
      scoreOrTitle: "98.4%",
      rankBadge: "x".repeat(41),
    });
    expect(longBadge.success).toBe(false);
    if (!longBadge.success) {
      expect(longBadge.error.issues[0]?.message).toBe("Rank badge is too long");
    }
  });

  it("validates updateAchievementSchema displayOrder strictly and rejects empty updates", () => {
    const validOrder = updateAchievementSchema.safeParse({
      id: VALID_UUID,
      displayOrder: "12",
    });
    expect(validOrder.success).toBe(true);
    if (validOrder.success) expect(validOrder.data.displayOrder).toBe(12);

    expect(
      updateAchievementSchema.safeParse({ id: VALID_UUID, displayOrder: "" })
        .success,
    ).toBe(false);
    expect(
      updateAchievementSchema.safeParse({ id: VALID_UUID, displayOrder: 1000 })
        .success,
    ).toBe(false);
    expect(updateAchievementSchema.safeParse({ id: VALID_UUID }).success).toBe(
      false,
    );
  });
});

// ==========================================
// 4. TC & MANDATORY DISCLOSURE
// ==========================================

describe("TC schemas", () => {
  it("defaults isVerified to true and validates issueDate and fileUrl", () => {
    const valid = createTcSchema.safeParse({
      tcNumber: "TC/2026/001",
      admissionNo: "ADM-101",
      studentName: "Priya Verma",
      fatherName: "Rajesh Verma",
      classLastStudied: "Class X",
      issueDate: "2026-12-23",
    });
    expect(valid.success).toBe(true);
    if (valid.success) expect(valid.data.isVerified).toBe(true);

    expect(
      createTcSchema.safeParse({
        tcNumber: "TC/2026/001",
        admissionNo: "ADM-101",
        studentName: "Priya Verma",
        fatherName: "Rajesh Verma",
        classLastStudied: "Class X",
        issueDate: "2026-02-29",
      }).success,
    ).toBe(false);

    expect(
      createTcSchema.safeParse({
        tcNumber: "TC/2026/001",
        admissionNo: "ADM-101",
        studentName: "Priya Verma",
        fatherName: "Rajesh Verma",
        classLastStudied: "Class X",
        issueDate: "2026-12-23",
        fileUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("does not apply default isVerified on partial updateTcSchema and rejects empty update", () => {
    const partial = updateTcSchema.safeParse({
      id: VALID_UUID,
      studentName: "Updated Name",
    });
    expect(partial.success).toBe(true);
    if (partial.success) expect(partial.data.isVerified).toBeUndefined();

    expect(updateTcSchema.safeParse({ id: VALID_UUID }).success).toBe(false);
  });

  it("validates tcVerifySchema strictly", () => {
    expect(
      tcVerifySchema.safeParse({
        tcNumber: "TC/2026/014",
        admissionNo: "ADM-014",
      }).success,
    ).toBe(true);
    expect(
      tcVerifySchema.safeParse({
        tcNumber: "T",
        admissionNo: "ADM-014",
      }).success,
    ).toBe(false);
  });
});

describe("disclosure schemas", () => {
  it("validates disclosure doc creation, strict partial updates, and empty-update guard", () => {
    const created = createDisclosureDocSchema.safeParse({
      code: "B1",
      title: "Affiliation Certificate",
      fileUrl: "/docs/affiliation.pdf",
    });
    expect(created.success).toBe(true);
    if (created.success) expect(created.data.displayOrder).toBe(0);

    expect(
      updateDisclosureDocSchema.safeParse({ id: VALID_UUID }).success,
    ).toBe(false);
    expect(
      updateDisclosureDocSchema.safeParse({ id: VALID_UUID, displayOrder: "" })
        .success,
    ).toBe(false);

    const partial = updateDisclosureDocSchema.safeParse({
      id: VALID_UUID,
      title: "Updated Certificate",
    });
    expect(partial.success).toBe(true);
    if (partial.success) expect(partial.data.displayOrder).toBeUndefined();
  });

  it("resultRowSchema coerces numeric strings and rejects passed greater than registered", () => {
    const valid = resultRowSchema.safeParse({
      year: "2026",
      registered: "100",
      passed: "100",
      passPercentage: "100%",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.registered).toBe(100);
      expect(valid.data.passed).toBe(100);
    }

    const invalid = resultRowSchema.safeParse({
      year: "2026",
      registered: 99,
      passed: 100,
      passPercentage: "100%",
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.error.issues[0]?.message).toBe(
        "Passed students cannot exceed registered students",
      );
    }
  });

  it("disclosureInfoSchema enforces nested strict objects and clean URL validation", () => {
    expect(
      disclosureInfoSchema.safeParse({
        staff: { totalTeachers: 25 },
      }).success,
    ).toBe(true);

    expect(
      disclosureInfoSchema.safeParse({
        staff: { totalTeachers: 25, extra: 1 },
      }).success,
    ).toBe(false);

    expect(
      disclosureInfoSchema.safeParse({
        infrastructure: { inspectionVideoUrl: "" },
      }).success,
    ).toBe(true);

    const badUrl = disclosureInfoSchema.safeParse({
      infrastructure: { inspectionVideoUrl: "http://evil.com/video.mp4" },
    });
    expect(badUrl.success).toBe(false);
    if (!badUrl.success) {
      expect(badUrl.error.issues[0]?.message).toBe(
        "Must be a valid https:// URL or relative /path",
      );
    }
  });
});

// ==========================================
// 5. PROGRAMS, FACULTY & ABOUT
// ==========================================

describe("program and faculty schemas", () => {
  it("applies defaults on createProgramSchema and keeps omitted fields undefined on PATCH", () => {
    const created = createProgramSchema.safeParse({
      title: "B.Sc. Computer Science",
    });
    expect(created.success).toBe(true);
    if (created.success) {
      expect(created.data.category).toBe("General");
      expect(created.data.displayOrder).toBe(0);
      expect(created.data.isPublished).toBe(false);
    }

    const partial = updateProgramSchema.safeParse({
      id: VALID_UUID,
      title: "Updated Program",
    });
    expect(partial.success).toBe(true);
    if (partial.success) {
      expect(partial.data.category).toBeUndefined();
      expect(partial.data.displayOrder).toBeUndefined();
      expect(partial.data.isPublished).toBeUndefined();
    }

    expect(
      updateProgramSchema.safeParse({ id: VALID_UUID, displayOrder: "" })
        .success,
    ).toBe(false);
    expect(updateProgramSchema.safeParse({ id: VALID_UUID }).success).toBe(
      false,
    );
  });

  it("applies defaults on createFacultySchema and keeps omitted fields undefined on PATCH", () => {
    const created = createFacultySchema.safeParse({
      name: "Dr. Meera Nair",
      designation: "Professor",
    });
    expect(created.success).toBe(true);
    if (created.success) {
      expect(created.data.displayOrder).toBe(0);
      expect(created.data.isPublished).toBe(false);
    }

    const partial = updateFacultySchema.safeParse({
      id: VALID_UUID,
      name: "Dr. Meera K. Nair",
    });
    expect(partial.success).toBe(true);
    if (partial.success) {
      expect(partial.data.displayOrder).toBeUndefined();
      expect(partial.data.isPublished).toBeUndefined();
    }

    expect(
      updateFacultySchema.safeParse({ id: VALID_UUID, displayOrder: "" })
        .success,
    ).toBe(false);
    expect(updateFacultySchema.safeParse({ id: VALID_UUID }).success).toBe(
      false,
    );
  });
});

describe("about and institutionContent schemas", () => {
  it("validates principalPhotoUrl and wraps aboutContentSchema strictly", () => {
    expect(
      aboutContentSchema.safeParse({ principalPhotoUrl: "" }).success,
    ).toBe(true);

    const badPhoto = aboutContentSchema.safeParse({
      principalPhotoUrl: "javascript:alert(1)",
    });
    expect(badPhoto.success).toBe(false);
    if (!badPhoto.success) {
      expect(badPhoto.error.issues[0]?.message).toBe(
        "Must be a valid https:// URL or relative /path",
      );
    }

    const tooLong = aboutContentSchema.safeParse({
      history: "a".repeat(2501),
    });
    expect(tooLong.success).toBe(false);
    if (!tooLong.success) {
      expect(tooLong.error.issues[0]?.message).toBe(
        "History must be under 2500 characters",
      );
    }

    expect(
      updateAboutSchema.safeParse({ about: {}, extra: true }).success,
    ).toBe(false);
  });

  it("validates institutionContentSchema mapEmbedUrl cleanly without union errors", () => {
    expect(
      institutionContentSchema.safeParse({ mapEmbedUrl: "" }).success,
    ).toBe(true);

    const badMap = institutionContentSchema.safeParse({
      mapEmbedUrl: "https://evil.com/maps",
    });
    expect(badMap.success).toBe(false);
    if (!badMap.success) {
      expect(badMap.error.issues[0]?.message).toBe(
        "Paste a valid Google Maps share link (maps.app.goo.gl) or Embed code",
      );
    }
  });
});

// ==========================================
// 6. VALIDATE INSTITUTION CONTENT FOR TYPE
// ==========================================

describe("validateInstitutionContentForType", () => {
  it.each<unknown>([null, undefined, "string", []])(
    "rejects non-object payload %j",
    (payload) => {
      expect(validateInstitutionContentForType("k12", payload)).toEqual({
        success: false,
        message: "Invalid content payload",
      });
    },
  );

  it.each(["university", "toString"])(
    "fails closed for invalid runtime schoolType %j",
    (badType) => {
      expect(
        validateInstitutionContentForType(badType as SchoolType, {
          [badType]: {},
        }),
      ).toEqual({
        success: false,
        message: "Invalid school type",
      });
    },
  );

  it("rejects cross-type payloads", () => {
    expect(validateInstitutionContentForType("k12", { preschool: {} })).toEqual(
      {
        success: false,
        message: "Fields for preschool are not allowed for a k12 institution",
      },
    );
  });

  it("rejects unexpected top-level keys and missing category payload", () => {
    expect(
      validateInstitutionContentForType("k12", { k12: {}, about: {} }),
    ).toEqual({
      success: false,
      message: "Unexpected field(s): about",
    });

    expect(validateInstitutionContentForType("k12", {})).toEqual({
      success: false,
      message: "Missing k12 content payload",
    });
  });

  it("enforces preschool ageCriteria minMonths <= maxMonths", () => {
    expect(
      validateInstitutionContentForType("preschool", {
        preschool: {
          ageCriteria: [
            { programName: "Nursery", minMonths: 48, maxMonths: 36 },
          ],
        },
      }),
    ).toEqual({
      success: false,
      message: "Minimum age cannot exceed maximum age",
    });
  });

  it("rejects unsafe college accreditationDocs fileUrl", () => {
    const result = validateInstitutionContentForType("college", {
      college: {
        accreditationDocs: [
          { title: "NAAC Certificate", fileUrl: "http://evil.com/naac.pdf" },
        ],
      },
    });
    expect(result).toEqual({
      success: false,
      message: "Must be a valid https:// URL or relative /path",
    });
  });

  it.each<[SchoolType, Record<string, unknown>]>([
    ["preschool", { preschool: { teacherChildRatio: "1:10" } }],
    ["k12", { k12: { boardName: "CBSE" } }],
    ["college", { college: { naacGrade: "A+" } }],
  ])("accepts valid content payload for %s", (schoolType, payload) => {
    const result = validateInstitutionContentForType(schoolType, payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.categoryData).toEqual(payload[schoolType]);
    }
  });
});
