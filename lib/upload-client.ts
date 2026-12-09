// lib/upload-client.ts
import type { UploadPurpose } from "@/lib/storage";

export async function uploadToR2(file: File, purpose: UploadPurpose) {
  const presignRes = await fetch("/api/admin/upload/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({
      purpose,
      contentType: file.type,
      sizeBytes: file.size,
    }),
  });

  const presign = await presignRes.json().catch(() => null);
  if (!presignRes.ok || !presign?.uploadUrl) {
    throw new Error(presign?.error || "Could not start upload");
  }

  const putRes = await fetch(presign.uploadUrl, {
    method: "PUT",
    headers: presign.headers,
    body: file,
  });

  if (!putRes.ok) {
    throw new Error("File upload to storage failed");
  }

  return {
    objectKey: presign.objectKey as string,
    publicUrl: presign.publicUrl as string | null,
  };
}