// lib/storage.ts
import crypto from "crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { UPLOAD_POLICY } from "@/lib/api-helpers";
import type { UserRole } from "@/lib/auth";
import type { SchoolModuleKey } from "@/lib/institution-capabilities";

type UploadKind = keyof typeof UPLOAD_POLICY;
type TenantAdminRole = Extract<UserRole, "school_admin" | "cms_manager">;

export interface UploadPurposeRule {
  kind: UploadKind;
  visibility: "public" | "private";
  roles: readonly TenantAdminRole[];
  module?: SchoolModuleKey;
}

export const UPLOAD_PURPOSE_RULES = {
  logo: {
    kind: "image",
    visibility: "public",
    roles: ["school_admin"],
  },
  about: {
    kind: "image",
    visibility: "public",
    roles: ["school_admin", "cms_manager"],
  },
  gallery: {
    kind: "image",
    visibility: "public",
    roles: ["school_admin", "cms_manager"],
  },
  faculty: {
    kind: "image",
    visibility: "public",
    roles: ["school_admin", "cms_manager"],
    module: "faculty",
  },
  achievement: {
    kind: "image",
    visibility: "public",
    roles: ["school_admin", "cms_manager"],
    module: "achievements",
  },
  notice: {
    kind: "document",
    visibility: "public",
    roles: ["school_admin", "cms_manager"],
  },
  program: {
    kind: "document",
    visibility: "public",
    roles: ["school_admin", "cms_manager"],
    module: "programs",
  },
  campus: {
    kind: "document",
    visibility: "public",
    roles: ["school_admin", "cms_manager"],
    module: "campusLife",
  },
  disclosure: {
    kind: "document",
    visibility: "public",
    roles: ["school_admin", "cms_manager"],
    module: "mandatoryDisclosure",
  },
  tc: {
    kind: "document",
    visibility: "private",
    roles: ["school_admin", "cms_manager"],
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

let cachedClient: S3Client | null = null;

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

// Append to lib/storage.ts

export function assertTenantObjectKey(schoolId: string, objectKey: string) {
  const prefix = `tenants/${schoolId}/`;
  if (!objectKey.startsWith(prefix) || objectKey.includes("..")) {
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
  const rule = UPLOAD_PURPOSE_RULES[params.purpose];
  const ext = MIME_TO_EXT[params.contentType];
  if (!ext) {
    throw new Error("Unsupported MIME type");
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

// Append to lib/storage.ts

export function extractTenantPublicKey(
  schoolId: string,
  rawUrl: string | null | undefined,
  purpose?: UploadPurpose,
): string | null {
  if (!rawUrl) return null;

  const baseEnv = process.env.R2_PUBLIC_BASE_URL?.trim();
  if (!baseEnv) return null;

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

  if (!key || key.includes("..") || key.includes("\\")) return null;

  const requiredPrefix = purpose
    ? `tenants/${schoolId}/${purpose}/`
    : `tenants/${schoolId}/`;

  if (!key.startsWith(requiredPrefix)) return null;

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