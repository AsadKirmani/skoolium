import { z } from "zod";
import { requireAdmin } from "@/lib/guards";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import {
  jsonError,
  jsonOk,
  parseJsonBody,
  UPLOAD_POLICY,
} from "@/lib/api-helpers";
import {
  createPresignedUpload,
  UPLOAD_PURPOSE_RULES,
  type UploadPurpose,
} from "@/lib/storage";

const PURPOSE_KEYS = Object.keys(UPLOAD_PURPOSE_RULES) as [
  UploadPurpose,
  ...UploadPurpose[],
];

const presignRequestSchema = z
  .object({
    purpose: z.enum(PURPOSE_KEYS),
    contentType: z.string().trim().min(3).max(100),
    sizeBytes: z.number().int().positive("File cannot be empty"),
  })
  .strict();

export async function POST(req: Request) {
  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = presignRequestSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid upload request",
      400,
    );
  }

  const { purpose, contentType, sizeBytes } = parsed.data;
  const normalizedType = contentType.split(";")[0].trim().toLowerCase();
  const rule = UPLOAD_PURPOSE_RULES[purpose];

  // Enforce role and optional-module access for this specific upload purpose
  const auth = await requireAdmin({
    permission: rule.permission,
    ...("module" in rule && rule.module ? { module: rule.module } : {}),
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School context is required for uploads", 400);
  }

  const schoolId = auth.session.schoolId;

  const rate = await checkDistributedRateLimit(
    `upload-presign:${schoolId}:${auth.session.userId}`,
    30,
    15 * 60 * 1000,
  );

  if (!rate.allowed) {
    return jsonError("Too many uploads. Please wait a few minutes.", 429, {
      "Retry-After": String(rate.retryAfterSec),
    });
  }

  const policy = UPLOAD_POLICY[rule.kind];
  const allowedTypes: readonly string[] = policy.allowedMimeTypes;

  if (!allowedTypes.includes(normalizedType)) {
    return jsonError(
      `Unsupported file type. Allowed: ${allowedTypes.join(", ")}`,
      400,
    );
  }

  if (sizeBytes > policy.maxBytes) {
    const maxMb = Math.round(policy.maxBytes / (1024 * 1024));
    return jsonError(`File exceeds the ${maxMb} MB size limit`, 400);
  }

  try {
    const signed = await createPresignedUpload({
      schoolId,
      purpose,
      contentType: normalizedType,
      sizeBytes,
    });

    return jsonOk(
      {
        uploadUrl: signed.uploadUrl,
        objectKey: signed.objectKey,
        publicUrl: signed.publicUrl,
        expiresInSec: signed.expiresInSec,
        headers: {
          "Content-Type": normalizedType,
        },
      },
      200,
    );
  } catch (err) {
    console.error("Presign upload error:", err);
    return jsonError("Failed to prepare file upload", 500);
  }
}
