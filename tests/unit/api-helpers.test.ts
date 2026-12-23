import { describe, expect, it } from "vitest";
import {
  jsonError,
  jsonOk,
  NO_STORE_HEADERS,
  parseDeleteId,
  parseJsonBody,
  parseUuid,
  safeAssetUrlSchema,
  UPLOAD_POLICY,
} from "@/lib/api-helpers";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("jsonOk and jsonError", () => {
  it("sets Cache-Control: no-store and merges extra headers", async () => {
    expect(NO_STORE_HEADERS).toEqual({ "Cache-Control": "no-store" });

    const okRes = jsonOk({ saved: true }, 201, { "X-Request-Id": "req-1" });
    expect(okRes.status).toBe(201);
    expect(okRes.headers.get("Cache-Control")).toBe("no-store");
    expect(okRes.headers.get("X-Request-Id")).toBe("req-1");
    await expect(okRes.json()).resolves.toEqual({ saved: true });

    const errRes = jsonError("Forbidden", 403, { "Retry-After": "60" });
    expect(errRes.status).toBe(403);
    expect(errRes.headers.get("Cache-Control")).toBe("no-store");
    expect(errRes.headers.get("Retry-After")).toBe("60");
    await expect(errRes.json()).resolves.toEqual({ error: "Forbidden" });
  });

  it("defaults status codes to 200 for jsonOk and 400 for jsonError", async () => {
    expect(jsonOk({ ok: true }).status).toBe(200);
    const errRes = jsonError("Bad request");
    expect(errRes.status).toBe(400);
    await expect(errRes.json()).resolves.toEqual({ error: "Bad request" });
  });
});

describe("parseJsonBody, parseUuid, and parseDeleteId", () => {
  it("parses valid JSON and returns 400 no-store error on malformed JSON", async () => {
    const validReq = new Request("https://skoolium.in/api/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Notice" }),
    });
    const parsed = await parseJsonBody(validReq);
    expect(parsed).toEqual({ ok: true, data: { title: "Notice" } });

    const badReq = new Request("https://skoolium.in/api/test", {
      method: "POST",
      body: "{not-json",
    });
    const failed = await parseJsonBody(badReq);
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.response.status).toBe(400);
      expect(failed.response.headers.get("Cache-Control")).toBe("no-store");
      await expect(failed.response.json()).resolves.toEqual({
        error: "Invalid JSON payload",
      });
    }
  });

  it("validates UUIDs with custom error labels", async () => {
    expect(parseUuid(VALID_UUID)).toEqual({ ok: true, id: VALID_UUID });

    const invalid = parseUuid("not-a-uuid", "notice ID");
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.response.status).toBe(400);
      await expect(invalid.response.json()).resolves.toEqual({
        error: "Invalid notice ID",
      });
    }
  });

  it("parseDeleteId accepts JSON body { id }, falls back to ?id=, and prefers body when present", async () => {
    const fromBody = new Request("https://skoolium.in/api/items", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: VALID_UUID }),
    });
    expect(await parseDeleteId(fromBody)).toEqual({ ok: true, id: VALID_UUID });

    const fromQuery = new Request(
      `https://skoolium.in/api/items?id=${VALID_UUID}`,
      { method: "DELETE" },
    );
    expect(await parseDeleteId(fromQuery)).toEqual({
      ok: true,
      id: VALID_UUID,
    });

    const emptyObjFallback = new Request(
      `https://skoolium.in/api/items?id=${VALID_UUID}`,
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      },
    );
    expect(await parseDeleteId(emptyObjFallback)).toEqual({
      ok: true,
      id: VALID_UUID,
    });

    const badBodyOverridesQuery = new Request(
      `https://skoolium.in/api/items?id=${VALID_UUID}`,
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "bad-id" }),
      },
    );
    const rejected = await parseDeleteId(badBodyOverridesQuery, "notice ID");
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.response.status).toBe(400);
      await expect(rejected.response.json()).resolves.toEqual({
        error: "Invalid notice ID",
      });
    }
  });
});

describe("safeAssetUrlSchema and UPLOAD_POLICY", () => {
  it("shares strict protocol and backslash/control-char guards", () => {
    expect(
      safeAssetUrlSchema.safeParse("https://cdn.skoolium.in/a.jpg").success,
    ).toBe(true);
    expect(safeAssetUrlSchema.safeParse("/docs/circular.pdf").success).toBe(
      true,
    );

    for (const bad of [
      "//evil.com/a.jpg",
      "/\\evil.com/a.jpg",
      "http://evil.com/a.jpg",
      "javascript:alert(1)",
      "https://cdn.skoolium.in/\na.jpg",
      "https://cdn.skoolium.in/\u0000a.jpg",
    ]) {
      expect(safeAssetUrlSchema.safeParse(bad).success).toBe(false);
    }
  });

  it("defines expected image and document upload policies", () => {
    expect(UPLOAD_POLICY.image.maxBytes).toBe(5 * 1024 * 1024);
    expect(UPLOAD_POLICY.image.allowedMimeTypes).toEqual([
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);
    expect(UPLOAD_POLICY.document.maxBytes).toBe(10 * 1024 * 1024);
    expect(UPLOAD_POLICY.document.allowedMimeTypes).toEqual([
      "application/pdf",
    ]);
  });
});
