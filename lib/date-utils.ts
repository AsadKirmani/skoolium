import { z } from "zod";

export const APP_TIMEZONE = "Asia/Kolkata";
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const ISO_DATE_TIME_REGEX =
  /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|z|[+-](\d{2}):(\d{2})))?$/;

export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

function isValidIsoDateTime(val: string): boolean {
  const match = ISO_DATE_TIME_REGEX.exec(val);
  if (!match) return false;

  if (!parseYmdDate(match[1])) return false;

  if (match[2] !== undefined) {
    const hour = Number(match[2]);
    const minute = Number(match[3]);
    const second = match[4] !== undefined ? Number(match[4]) : 0;
    if (hour > 23 || minute > 59 || second > 59) return false;
  }

  if (match[7] !== undefined) {
    const tzHour = Number(match[7]);
    const tzMinute = Number(match[8]);
    if (tzHour > 23 || tzMinute > 59) return false;
  }

  const ms = Date.parse(val);
  if (Number.isNaN(ms)) return false;

  const year = new Date(ms).getUTCFullYear();
  return year >= 2000 && year <= 2100;
}

/**
 * Validates an ISO-8601 date (`YYYY-MM-DD`) or timezone-qualified datetime string
 * and normalizes it to a UTC Date.
 * Rejects rollover/invalid dates, naive datetimes without offset/Z, and years outside 2000-2100.
 */
export const isoDateTimeSchema = z
  .string()
  .trim()
  .refine(isValidIsoDateTime, "Invalid date format. Use ISO-8601 date/time.")
  .transform((val) => new Date(val));

/**
 * Returns the UTC Date corresponding to 23:59:59.999 IST of today.
 * Safe on UTC servers (Vercel/Docker) without timezone drift.
 */
export function getEndOfTodayIst(now = new Date()): Date {
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);
  const endOfIstDayUtcMs =
    Date.UTC(
      istNow.getUTCFullYear(),
      istNow.getUTCMonth(),
      istNow.getUTCDate(),
      23,
      59,
      59,
      999,
    ) - IST_OFFSET_MS;
  return new Date(endOfIstDayUtcMs);
}

export function formatDateIst(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: APP_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateInputIst(
  value: Date | string | null | undefined,
): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const d = String(ist.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Strictly parses a YYYY-MM-DD string into calendar parts without timezone drift.
 */
export function parseYmdDate(value: string): CalendarDateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Calculates completed age in months from a YYYY-MM-DD DOB relative to today in IST.
 * Returns null if the DOB is invalid or in the future.
 */
export function calculateAgeMonthsIst(
  dobYmd: string,
  now = new Date(),
): number | null {
  const birth = parseYmdDate(dobYmd);
  const today = parseYmdDate(formatDateInputIst(now));
  if (!birth || !today) return null;

  const birthMs = Date.UTC(birth.year, birth.month - 1, birth.day);
  const todayMs = Date.UTC(today.year, today.month - 1, today.day);
  if (birthMs > todayMs) return null;

  const totalMonths =
    (today.year - birth.year) * 12 +
    (today.month - birth.month) -
    (today.day < birth.day ? 1 : 0);

  return Math.max(0, totalMonths);
}
