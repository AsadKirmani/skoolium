import crypto from "crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { UPLOAD_POLICY } from "@/lib/api-helpers";
import type { SchoolModuleKey } from "@/lib/institution-capabilities";
import type { Permission } from "@/lib/permissions";

type UploadKind = keyof typeof UPLOAD_POLICY;

export interface UploadPurposeRule {
  kind: UploadKind;
  visibility: "public" | "private";
  permission: Permission;
  module?: SchoolModuleKey;
}

export const UPLOAD_PURPOSE_RULES = {
  logo: {
    kind: "image",
    visibility: "public",
    permission: "school.profile.edit",
  },
  about: {
    kind: "image",
    visibility: "public",
    permission: "cms.content.write",
  },
  gallery: {
    kind: "image",
    visibility: "public",
    permission: "cms.content.write",
  },
  faculty: {
    kind: "image",
    visibility: "public",
    permission: "cms.content.write",
    module: "faculty",
  },
  achievement: {
    kind: "image",
    visibility: "public",
    permission: "cms.content.write",
    module: "achievements",
  },
  notice: {
    kind: "document",
    visibility: "public",
    permission: "cms.content.write",
  },
  program: {
    kind: "document",
    visibility: "public",
    permission: "cms.content.write",
    module: "programs",
  },
  campus: {
    kind: "document",
    visibility: "public",
    permission: "cms.content.write",
    module: "campusLife",
  },
  disclosure: {
    kind: "document",
    visibility: "public",
    permission: "cms.content.write",
    module: "mandatoryDisclosure",
  },
  tc: {
    kind: "document",
    visibility: "private",
    permission: "cms.content.write",
    module: "tcVerification",
  },
} as const satisfies Record<string, UploadPurposeRule>;

export type UploadPurpose = keyof typeof UPLOAD_PURPOSE_RULES;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

const SCHOOL_ID_REGEX = /^[a-zA-Z0-9_-]{1,100}$/;
const MAX_PRIVATE_DOWNLOAD_TTL_SEC = 3600;

let cachedClient: S3Client | null = null;

function hasControlOrBackslash(val: string): boolean {
  for (let i = 0; i < val.length; i++) {
    const code = val.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

function hasUnsafeObjectKeySegments(key: string): boolean {
  return (
    !key ||
    hasControlOrBackslash(key) ||
    key
      .split("/")
      .some((segment) => !segment || segment === "." || segment === "..")
  );
}

function hasRawPathTraversal(rawUrl: string): boolean {
  const withoutOrigin = rawUrl.replace(
    /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/?#]*/,
    "",
  );
  const pathOnly = withoutOrigin.split(/[?#]/, 1)[0];
  if (pathOnly.includes("\\") || /%5c/i.test(pathOnly)) return true;
  return pathOnly.split("/").some((segment) => {
    const normalized = segment.replace(/%2e/gi, ".");
    return normalized === "." || normalized === "..";
  });
}

function assertValidSchoolId(schoolId: string): void {
  if (!SCHOOL_ID_REGEX.test(schoolId)) {
    throw new Error("Invalid school ID");
  }
}

function requireEnv(name: string): string {
  const val = process.env[name]?.trim();
  if (!val) throw new Error(`Missing required storage env var: ${name}`);
  return val;
}

function getR2Client(): S3Client {
  if (cachedClient) return cachedClient;

  const accountId = requireEnv("R2_ACCOUNT_ID");
  cachedClient = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });

  return cachedClient;
}

function getBucketName(visibility: "public" | "private"): string {
  return visibility === "public"
    ? requireEnv("R2_PUBLIC_BUCKET")
    : requireEnv("R2_PRIVATE_BUCKET");
}

export function assertTenantObjectKey(schoolId: string, objectKey: string) {
  assertValidSchoolId(schoolId);
  const prefix = `tenants/${schoolId}/`;
  if (!objectKey.startsWith(prefix)) {
    throw new Error("Object key does not belong to this tenant");
  }
  const rest = objectKey.slice(prefix.length);
  if (hasUnsafeObjectKeySegments(rest)) {
    throw new Error("Object key does not belong to this tenant");
  }
}

export interface PresignedUploadResult {
  uploadUrl: string;
  objectKey: string;
  publicUrl: string | null;
  expiresInSec: number;
}

export async function createPresignedUpload(params: {
  schoolId: string;
  purpose: UploadPurpose;
  contentType: string;
  sizeBytes: number;
}): Promise<PresignedUploadResult> {
  assertValidSchoolId(params.schoolId);

  if (
    !Object.prototype.hasOwnProperty.call(UPLOAD_PURPOSE_RULES, params.purpose)
  ) {
    throw new Error("Unsupported upload purpose");
  }

  const rule = UPLOAD_PURPOSE_RULES[params.purpose];
  const policy = UPLOAD_POLICY[rule.kind];

  if (
    !(policy.allowedMimeTypes as readonly string[]).includes(params.contentType)
  ) {
    throw new Error(`Unsupported MIME type for ${params.purpose}`);
  }

  const ext = MIME_TO_EXT[params.contentType];
  if (!ext) {
    throw new Error("Unsupported MIME type");
  }

  if (
    !Number.isInteger(params.sizeBytes) ||
    params.sizeBytes <= 0 ||
    params.sizeBytes > policy.maxBytes
  ) {
    throw new Error(`File size must be between 1 and ${policy.maxBytes} bytes`);
  }

  const bucket = getBucketName(rule.visibility);
  const objectKey = `tenants/${params.schoolId}/${params.purpose}/${crypto.randomUUID()}.${ext}`;
  const expiresInSec = 60;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: params.contentType,
    ContentLength: params.sizeBytes,
    CacheControl:
      rule.visibility === "public"
        ? "public, max-age=31536000, immutable"
        : "private, no-store",
  });

  const uploadUrl = await getSignedUrl(getR2Client(), command, {
    expiresIn: expiresInSec,
  });

  const publicUrl =
    rule.visibility === "public"
      ? `${requireEnv("R2_PUBLIC_BASE_URL").replace(/\/+$/, "")}/${objectKey}`
      : null;

  return { uploadUrl, objectKey, publicUrl, expiresInSec };
}

export async function createPrivateDownloadUrl(
  schoolId: string,
  objectKey: string,
  expiresInSec = 120,
): Promise<string> {
  assertTenantObjectKey(schoolId, objectKey);

  if (
    !Number.isInteger(expiresInSec) ||
    expiresInSec < 1 ||
    expiresInSec > MAX_PRIVATE_DOWNLOAD_TTL_SEC
  ) {
    throw new Error(
      `expiresInSec must be an integer between 1 and ${MAX_PRIVATE_DOWNLOAD_TTL_SEC}`,
    );
  }

  const command = new GetObjectCommand({
    Bucket: getBucketName("private"),
    Key: objectKey,
    ResponseContentDisposition: "inline",
  });

  return getSignedUrl(getR2Client(), command, { expiresIn: expiresInSec });
}

export async function deleteTenantObject(
  schoolId: string,
  objectKey: string,
  visibility: "public" | "private",
): Promise<void> {
  assertTenantObjectKey(schoolId, objectKey);

  await getR2Client().send(
    new DeleteObjectCommand({
      Bucket: getBucketName(visibility),
      Key: objectKey,
    }),
  );
}

export function extractTenantPublicKey(
  schoolId: string,
  rawUrl: string | null | undefined,
  purpose?: UploadPurpose,
): string | null {
  if (!rawUrl || !SCHOOL_ID_REGEX.test(schoolId)) return null;
  if (
    purpose !== undefined &&
    !Object.prototype.hasOwnProperty.call(UPLOAD_PURPOSE_RULES, purpose)
  ) {
    return null;
  }

  const baseEnv = process.env.R2_PUBLIC_BASE_URL?.trim();
  if (!baseEnv) return null;
  const trimmedUrl = rawUrl.trim();
  if (hasRawPathTraversal(trimmedUrl)) return null;
  let base: URL;
  let target: URL;
  try {
    base = new URL(baseEnv);
    target = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (target.origin !== base.origin) return null;

  const basePath = base.pathname.replace(/\/+$/, "");
  const expectedPathPrefix = `${basePath}/`;
  if (!target.pathname.startsWith(expectedPathPrefix)) return null;

  const rawKey = target.pathname.slice(expectedPathPrefix.length);
  let key: string;
  try {
    key = decodeURIComponent(rawKey);
  } catch {
    return null;
  }

  if (hasUnsafeObjectKeySegments(key)) return null;

  const requiredPrefix = purpose
    ? `tenants/${schoolId}/${purpose}/`
    : `tenants/${schoolId}/`;

  if (!key.startsWith(requiredPrefix) || key.length <= requiredPrefix.length) {
    return null;
  }

  return key;
}

/**
 * Best-effort deletion of a public R2 asset owned by `schoolId`.
 * Silently skips external URLs, null values, or keys owned by another tenant/purpose.
 */
export async function cleanupPublicAsset(
  schoolId: string,
  rawUrl: string | null | undefined,
  purpose?: UploadPurpose,
): Promise<void> {
  const objectKey = extractTenantPublicKey(schoolId, rawUrl, purpose);
  if (!objectKey) return;

  try {
    await deleteTenantObject(schoolId, objectKey, "public");
  } catch (err) {
    console.warn(
      `[storage] Failed to delete orphaned R2 object (${objectKey}):`,
      err,
    );
  }
}
