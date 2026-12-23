import { describe, expect, it } from "vitest";
import { buildCursorPage, parseCursorPageParams } from "@/lib/pagination";

const BASE_URL = "https://skoolium.in/api/admin/enquiries";
const UUID_1 = "550e8400-e29b-41d4-a716-446655440001";
const UUID_2 = "550e8400-e29b-41d4-a716-446655440002";
const UUID_3 = "550e8400-e29b-41d4-a716-446655440003";

function encodeBase64Url(value: unknown): string {
  const raw = typeof value === "string" ? value : JSON.stringify(value);
  return Buffer.from(raw, "utf8").toString("base64url");
}

describe("parseCursorPageParams", () => {
  it("uses default limit and null cursor when query params are omitted or blank", () => {
    expect(parseCursorPageParams(BASE_URL)).toEqual({
      ok: true,
      limit: 50,
      cursor: null,
    });

    expect(
      parseCursorPageParams(`${BASE_URL}?limit=%20%20&cursor=%20%20`, {
        defaultLimit: 20,
        maxLimit: 40,
      }),
    ).toEqual({
      ok: true,
      limit: 20,
      cursor: null,
    });
  });

  it("parses valid limit values and clamps them to maxLimit", () => {
    expect(parseCursorPageParams(`${BASE_URL}?limit=25`)).toEqual({
      ok: true,
      limit: 25,
      cursor: null,
    });

    expect(parseCursorPageParams(`${BASE_URL}?limit=500`)).toEqual({
      ok: true,
      limit: 100,
      cursor: null,
    });

    expect(
      parseCursorPageParams(`${BASE_URL}?limit=50`, { maxLimit: 30 }),
    ).toEqual({
      ok: true,
      limit: 30,
      cursor: null,
    });
  });

  it.each(["0", "-5", "10.5", "abc", "Infinity"])(
    "rejects invalid limit %j",
    (rawLimit) => {
      expect(parseCursorPageParams(`${BASE_URL}?limit=${rawLimit}`)).toEqual({
        ok: false,
        error: "Invalid limit parameter",
      });
    },
  );

  it("decodes a valid composite base64url cursor into a Date and UUID", () => {
    const cursor = encodeBase64Url({
      createdAt: "2026-12-23T10:15:30.000Z",
      id: UUID_1,
    });

    const parsed = parseCursorPageParams(`${BASE_URL}?cursor=${cursor}`);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.cursor?.id).toBe(UUID_1);
      expect(parsed.cursor?.createdAt).toBeInstanceOf(Date);
      expect(parsed.cursor?.createdAt.toISOString()).toBe(
        "2026-12-23T10:15:30.000Z",
      );
    }
  });

  it.each(["not+base64/url=", "cursor!invalid", encodeBase64Url("not-json")])(
    "rejects malformed base64url or non-JSON cursor %j",
    (badCursor) => {
      expect(
        parseCursorPageParams(
          `${BASE_URL}?cursor=${encodeURIComponent(badCursor)}`,
        ),
      ).toEqual({
        ok: false,
        error: "Malformed pagination cursor",
      });
    },
  );

  it.each([
    { createdAt: "2026-12-23T10:15:30.000Z" },
    { id: UUID_1 },
    { createdAt: "2026-12-23T10:15:30.000Z", id: "not-a-uuid" },
    { createdAt: "2026-02-31T10:15:30.000Z", id: UUID_1 },
    { createdAt: "2026-12-23T10:15:30", id: UUID_1 },
    { createdAt: "hello 2026", id: UUID_1 },
    { createdAt: "2026-12-23T10:15:30.000Z", id: UUID_1, extra: true },
  ])("rejects invalid cursor payload %j", (payload) => {
    const cursor = encodeBase64Url(payload);
    expect(parseCursorPageParams(`${BASE_URL}?cursor=${cursor}`)).toEqual({
      ok: false,
      error: "Invalid pagination cursor",
    });
  });
});

describe("buildCursorPage", () => {
  const rows = [
    { id: UUID_1, createdAt: new Date("2026-12-23T12:00:00.000Z") },
    { id: UUID_2, createdAt: "2026-12-23T11:00:00.000Z" },
    { id: UUID_3, createdAt: new Date("2026-12-23T10:00:00.000Z") },
  ];

  it("slices rows to limit and emits a cursor that round-trips cleanly", () => {
    const page = buildCursorPage(rows, 2);

    expect(page.hasMore).toBe(true);
    expect(page.items).toHaveLength(2);
    expect(page.items.map((item) => item.id)).toEqual([UUID_1, UUID_2]);
    expect(page.nextCursor).not.toBeNull();

    const parsed = parseCursorPageParams(
      `${BASE_URL}?limit=2&cursor=${page.nextCursor}`,
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.cursor?.id).toBe(UUID_2);
      expect(parsed.cursor?.createdAt.toISOString()).toBe(
        "2026-12-23T11:00:00.000Z",
      );
    }
  });

  it("returns null nextCursor when rows do not exceed limit or items are empty", () => {
    expect(buildCursorPage(rows, 3)).toEqual({
      items: rows,
      nextCursor: null,
      hasMore: false,
    });

    expect(buildCursorPage([], 10)).toEqual({
      items: [],
      nextCursor: null,
      hasMore: false,
    });

    expect(buildCursorPage(rows, 0)).toEqual({
      items: [],
      nextCursor: null,
      hasMore: false,
    });
  });

  it("throws when the cursor row contains an invalid createdAt timestamp", () => {
    expect(() =>
      buildCursorPage(
        [
          { id: UUID_1, createdAt: "invalid-date" },
          { id: UUID_2, createdAt: "2026-12-23T10:00:00.000Z" },
        ],
        1,
      ),
    ).toThrow("Invalid row createdAt timestamp");
  });
});
