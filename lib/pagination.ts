import { z } from "zod";
import { isoDateTimeSchema } from "@/lib/date-utils";

const BASE64URL_REGEX = /^[A-Za-z0-9_-]+$/;

const cursorPayloadSchema = z
  .object({
    createdAt: isoDateTimeSchema,
    id: z.string().uuid(),
  })
  .strict();

export interface CompositeCursor {
  createdAt: Date;
  id: string;
}

export type ParsedCursorPage =
  | { ok: true; limit: number; cursor: CompositeCursor | null }
  | { ok: false; error: string };

export function parseCursorPageParams(
  reqUrl: string,
  options?: { defaultLimit?: number; maxLimit?: number },
): ParsedCursorPage {
  const defaultLimit = options?.defaultLimit ?? 50;
  const maxLimit = options?.maxLimit ?? 100;

  const { searchParams } = new URL(reqUrl);
  const rawLimit = searchParams.get("limit");
  const rawCursor = searchParams.get("cursor");

  let limit = defaultLimit;
  if (rawLimit !== null && rawLimit.trim() !== "") {
    const parsedNum = Number(rawLimit);
    if (!Number.isInteger(parsedNum) || parsedNum < 1) {
      return { ok: false, error: "Invalid limit parameter" };
    }
    limit = Math.min(parsedNum, maxLimit);
  }

  const trimmedCursor = rawCursor?.trim() ?? "";
  if (trimmedCursor === "") {
    return { ok: true, limit, cursor: null };
  }

  if (!BASE64URL_REGEX.test(trimmedCursor)) {
    return { ok: false, error: "Malformed pagination cursor" };
  }

  try {
    const decoded = Buffer.from(trimmedCursor, "base64url").toString("utf8");
    const json = JSON.parse(decoded);
    const parsed = cursorPayloadSchema.safeParse(json);
    if (!parsed.success) {
      return { ok: false, error: "Invalid pagination cursor" };
    }

    return {
      ok: true,
      limit,
      cursor: { createdAt: parsed.data.createdAt, id: parsed.data.id },
    };
  } catch {
    return { ok: false, error: "Malformed pagination cursor" };
  }
}

export function buildCursorPage<
  T extends { id: string; createdAt: Date | string },
>(
  rows: T[],
  limit: number,
): {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
} {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;

  if (!hasMore || items.length === 0) {
    return { items, nextCursor: null, hasMore: false };
  }

  const last = items[items.length - 1];
  const lastDate =
    last.createdAt instanceof Date
      ? last.createdAt
      : new Date(String(last.createdAt));

  if (Number.isNaN(lastDate.getTime())) {
    throw new Error("Invalid row createdAt timestamp");
  }

  const nextCursor = Buffer.from(
    JSON.stringify({
      createdAt: lastDate.toISOString(),
      id: last.id,
    }),
    "utf8",
  ).toString("base64url");

  return { items, nextCursor, hasMore: true };
}
