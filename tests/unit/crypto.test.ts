import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decryptDbUrl, encryptDbUrl } from "@/lib/prisma/crypto";

const TEST_KEY =
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const OTHER_KEY =
  "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";
const SAMPLE_DB_URL =
  "postgresql://school_user:s3cr3t%21@db.example.com:5432/tenant_1?sslmode=require";

function flipFirstHexChar(hex: string): string {
  const replacement = hex[0].toLowerCase() === "a" ? "b" : "a";
  return replacement + hex.slice(1);
}

describe("tenant database URL encryption", () => {
  beforeEach(() => {
    vi.stubEnv("TENANT_ENCRYPTION_KEY", TEST_KEY);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("round-trips a PostgreSQL URL including special characters and uppercase hex keys", () => {
    const encrypted = encryptDbUrl(SAMPLE_DB_URL);
    expect(decryptDbUrl(encrypted)).toBe(SAMPLE_DB_URL);

    vi.stubEnv("TENANT_ENCRYPTION_KEY", TEST_KEY.toUpperCase());
    expect(decryptDbUrl(encrypted)).toBe(SAMPLE_DB_URL);
  });

  it("uses a fresh random IV on every encryption call", () => {
    const first = encryptDbUrl(SAMPLE_DB_URL);
    const second = encryptDbUrl(SAMPLE_DB_URL);

    expect(first).not.toBe(second);
    expect(first.split(":")[0]).not.toBe(second.split(":")[0]);
    expect(decryptDbUrl(first)).toBe(SAMPLE_DB_URL);
    expect(decryptDbUrl(second)).toBe(SAMPLE_DB_URL);
  });

  it("refuses to encrypt an empty database URL", () => {
    expect(() => encryptDbUrl("")).toThrow(
      "Cannot encrypt an empty database URL.",
    );
  });

  it.each([
    ["empty", ""],
    ["too short", "abcd"],
    ["too long", `${TEST_KEY}00`],
    ["non-hex 64 chars", "z".repeat(64)],
  ])("throws for invalid TENANT_ENCRYPTION_KEY (%s)", (_label, badKey) => {
    const encrypted = encryptDbUrl(SAMPLE_DB_URL);
    vi.stubEnv("TENANT_ENCRYPTION_KEY", badKey);

    expect(() => encryptDbUrl(SAMPLE_DB_URL)).toThrow(
      "TENANT_ENCRYPTION_KEY must be a 64-character hex string (32 bytes).",
    );
    expect(() => decryptDbUrl(encrypted)).toThrow(
      "TENANT_ENCRYPTION_KEY must be a 64-character hex string (32 bytes).",
    );
  });

  it("throws when TENANT_ENCRYPTION_KEY is unset", () => {
    delete process.env["TENANT_ENCRYPTION_KEY"];
    expect(() => encryptDbUrl(SAMPLE_DB_URL)).toThrow(
      "TENANT_ENCRYPTION_KEY must be a 64-character hex string (32 bytes).",
    );
  });

  it.each([
    "",
    "onlyonepart",
    "a:b",
    "a:b:c:d",
    `${"a".repeat(22)}:${"b".repeat(32)}:abcd`,
    `${"a".repeat(24)}:${"b".repeat(24)}:abcd`,
    `${"a".repeat(24)}:${"b".repeat(32)}:abc`,
    `${"a".repeat(24)}:${"b".repeat(32)}:zzzz`,
    `${"a".repeat(24)}:${"b".repeat(32)}:`,
  ])("rejects malformed encrypted payload %j", (badPayload) => {
    expect(() => decryptDbUrl(badPayload)).toThrow(
      "Invalid encrypted db_connection_ref format.",
    );
  });

  it("rejects tampered IV, auth tag, ciphertext, and wrong decryption keys", () => {
    const [ivHex, tagHex, dataHex] = encryptDbUrl(SAMPLE_DB_URL).split(":");

    expect(() =>
      decryptDbUrl(`${flipFirstHexChar(ivHex)}:${tagHex}:${dataHex}`),
    ).toThrow();
    expect(() =>
      decryptDbUrl(`${ivHex}:${flipFirstHexChar(tagHex)}:${dataHex}`),
    ).toThrow();
    expect(() =>
      decryptDbUrl(`${ivHex}:${tagHex}:${flipFirstHexChar(dataHex)}`),
    ).toThrow();

    vi.stubEnv("TENANT_ENCRYPTION_KEY", OTHER_KEY);
    expect(() => decryptDbUrl(`${ivHex}:${tagHex}:${dataHex}`)).toThrow();
  });
});
