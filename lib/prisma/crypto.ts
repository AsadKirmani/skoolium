import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGO = "aes-256-gcm";
const KEY_HEX_REGEX = /^[0-9a-fA-F]{64}$/;
const IV_HEX_REGEX = /^[0-9a-fA-F]{24}$/;
const TAG_HEX_REGEX = /^[0-9a-fA-F]{32}$/;
const DATA_HEX_REGEX = /^(?:[0-9a-fA-F]{2})+$/;

function getKey(): Buffer {
  const hex = process.env["TENANT_ENCRYPTION_KEY"];
  if (!hex || !KEY_HEX_REGEX.test(hex)) {
    throw new Error(
      "TENANT_ENCRYPTION_KEY must be a 64-character hex string (32 bytes).",
    );
  }
  return Buffer.from(hex, "hex");
}

export function encryptDbUrl(plainUrl: string): string {
  if (!plainUrl) {
    throw new Error("Cannot encrypt an empty database URL.");
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, getKey(), iv, { authTagLength: 16 });
  const encrypted = Buffer.concat([
    cipher.update(plainUrl, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptDbUrl(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted db_connection_ref format.");
  }

  const [ivHex, tagHex, dataHex] = parts;
  if (
    !IV_HEX_REGEX.test(ivHex) ||
    !TAG_HEX_REGEX.test(tagHex) ||
    !DATA_HEX_REGEX.test(dataHex)
  ) {
    throw new Error("Invalid encrypted db_connection_ref format.");
  }

  const decipher = createDecipheriv(ALGO, getKey(), Buffer.from(ivHex, "hex"), {
    authTagLength: 16,
  });
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}
