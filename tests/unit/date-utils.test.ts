import { describe, expect, it } from "vitest";
import {
  APP_TIMEZONE,
  calculateAgeMonthsIst,
  formatDateInputIst,
  formatDateIst,
  getEndOfTodayIst,
  isoDateTimeSchema,
  parseYmdDate,
} from "@/lib/date-utils";

describe("APP_TIMEZONE and isoDateTimeSchema", () => {
  it("uses Asia/Kolkata as the application timezone", () => {
    expect(APP_TIMEZONE).toBe("Asia/Kolkata");
  });

  it.each<[string, string]>([
    ["2026-12-23", "2026-12-23T00:00:00.000Z"],
    ["  2026-12-23T14:30:00.000Z  ", "2026-12-23T14:30:00.000Z"],
    ["2026-12-23T14:30Z", "2026-12-23T14:30:00.000Z"],
    ["2026-12-23T14:30:00+05:30", "2026-12-23T09:00:00.000Z"],
    ["2026-12-23T23:59:59.123456789z", "2026-12-23T23:59:59.123Z"],
    ["2024-02-29T00:00:00Z", "2024-02-29T00:00:00.000Z"],
    ["2000-01-01T00:00:00Z", "2000-01-01T00:00:00.000Z"],
    ["2100-12-31T23:59:59Z", "2100-12-31T23:59:59.000Z"],
  ])("parses valid ISO date/time %j to %s", (input, expectedIso) => {
    const result = isoDateTimeSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBeInstanceOf(Date);
      expect(result.data.toISOString()).toBe(expectedIso);
    }
  });

  it.each([
    "",
    "2026-02-31",
    "2026-02-29",
    "2026-04-31T10:00:00Z",
    "2026-12-23T14:30:00",
    "2026-12-23 14:30:00Z",
    "2026-12-23T24:00:00Z",
    "2026-12-23T12:60:00Z",
    "2026-12-23T12:00:60Z",
    "2026-12-23T12:00:00+24:00",
    "2026-12-23T12:00:00+05:60",
    "12/23/2026",
    "hello 2026",
    "1999-12-31T23:59:59Z",
    "2100-12-31T23:59:59-05:00",
    "2101-01-01T00:00:00Z",
  ])("rejects invalid, rollover, naive, or out-of-range input %j", (input) => {
    const result = isoDateTimeSchema.safeParse(input);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Invalid date format. Use ISO-8601 date/time.",
      );
    }
  });
});

describe("IST boundary helpers", () => {
  it("getEndOfTodayIst handles IST midnight and year rollovers cleanly", () => {
    expect(
      getEndOfTodayIst(new Date("2026-12-23T10:00:00.000Z")).toISOString(),
    ).toBe("2026-12-23T18:29:59.999Z");
    expect(
      getEndOfTodayIst(new Date("2026-12-23T18:29:59.999Z")).toISOString(),
    ).toBe("2026-12-23T18:29:59.999Z");
    expect(
      getEndOfTodayIst(new Date("2026-12-23T18:30:00.000Z")).toISOString(),
    ).toBe("2026-12-24T18:29:59.999Z");
    expect(
      getEndOfTodayIst(new Date("2026-12-31T19:00:00.000Z")).toISOString(),
    ).toBe("2027-01-01T18:29:59.999Z");
  });

  it("formatDateIst formats dates in IST and returns empty string for invalid inputs", () => {
    expect(formatDateIst("2026-12-23T18:29:59.999Z")).toBe("23 Dec 2026");
    expect(formatDateIst("2026-12-23T18:30:00.000Z")).toBe("24 Dec 2026");

    for (const invalid of [null, undefined, "", "not-a-date", new Date(NaN)]) {
      expect(formatDateIst(invalid)).toBe("");
    }
  });

  it("formatDateInputIst formats YYYY-MM-DD in IST and returns empty string for invalid inputs", () => {
    expect(formatDateInputIst("2026-12-23T18:29:59.999Z")).toBe("2026-12-23");
    expect(formatDateInputIst("2026-12-23T18:30:00.000Z")).toBe("2026-12-24");
    expect(formatDateInputIst("2025-12-31T20:00:00.000Z")).toBe("2026-01-01");

    for (const invalid of [null, undefined, "", "invalid", new Date(NaN)]) {
      expect(formatDateInputIst(invalid)).toBe("");
    }
  });
});

describe("parseYmdDate and calculateAgeMonthsIst", () => {
  it("parseYmdDate strictly parses calendar dates and rejects invalid ones", () => {
    expect(parseYmdDate("2026-12-23")).toEqual({
      year: 2026,
      month: 12,
      day: 23,
    });
    expect(parseYmdDate("  2024-02-29  ")).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });

    for (const bad of [
      "2026-02-29",
      "2026-04-31",
      "2026-13-01",
      "2026-00-10",
      "23-12-2026",
      "2026-12-23T00:00:00Z",
      "",
    ]) {
      expect(parseYmdDate(bad)).toBeNull();
    }
  });

  it("calculateAgeMonthsIst handles exact birthdays, IST midnight rollovers, and invalid/future DOBs", () => {
    const middayIst = new Date("2026-12-23T05:00:00.000Z"); // 2026-12-23 IST
    expect(calculateAgeMonthsIst("2024-12-23", middayIst)).toBe(24);
    expect(calculateAgeMonthsIst("2024-12-24", middayIst)).toBe(23);
    expect(calculateAgeMonthsIst("2026-12-23", middayIst)).toBe(0);
    expect(calculateAgeMonthsIst("2026-12-24", middayIst)).toBeNull();

    const midnightRolloverIst = new Date("2026-12-23T18:30:00.000Z"); // 2026-12-24 IST
    expect(calculateAgeMonthsIst("2024-12-24", midnightRolloverIst)).toBe(24);
    expect(calculateAgeMonthsIst("2026-12-24", midnightRolloverIst)).toBe(0);
    expect(calculateAgeMonthsIst("2026-12-25", midnightRolloverIst)).toBeNull();

    for (const bad of ["2026-02-29", "invalid", ""]) {
      expect(calculateAgeMonthsIst(bad, middayIst)).toBeNull();
    }
  });
});