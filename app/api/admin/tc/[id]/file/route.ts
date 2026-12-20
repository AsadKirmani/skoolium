import { requireAdmin } from "@/lib/guards";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { jsonError, jsonOk, parseUuid } from "@/lib/api-helpers";
import { createPrivateDownloadUrl } from "@/lib/storage";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function isSafeHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export async function GET(_req: Request, context: RouteContext) {
  const auth = await requireAdmin({
    permission: "cms.content.view",
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId;
  if (!schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const { id } = await context.params;
  const parsedId = parseUuid(id, "TC record ID");
  if (!parsedId.ok) return parsedId.response;

  const rate = await checkDistributedRateLimit(
    `tc-file:${schoolId}:${auth.session.userId}`,
    60,
    15 * 60 * 1000,
  );
  if (!rate.allowed) {
    return jsonError("Too many file requests. Please try again shortly.", 429, {
      "Retry-After": String(rate.retryAfterSec),
    });
  }

  try {
    const record = await auth.tenantDb.orm.public.TcRecords.select(
      "id",
      "tcNumber",
      "fileUrl",
    )
      .where({ id: parsedId.id })
      .first();

    if (!record) {
      return jsonError("TC record not found", 404);
    }

    const storedRef = record.fileUrl?.trim();
    if (!storedRef) {
      return jsonError("No PDF file is attached to this TC record", 404);
    }

    const expectedPrefix = `tenants/${schoolId}/tc/`;

    // Private R2 object key path
    if (storedRef.startsWith(expectedPrefix) && !storedRef.includes("..")) {
      const expiresInSec = 120;
      const downloadUrl = await createPrivateDownloadUrl(
        schoolId,
        storedRef,
        expiresInSec,
      );

      return jsonOk({
        url: downloadUrl,
        tcNumber: record.tcNumber,
        expiresInSec,
      });
    }

    // Legacy external HTTPS link fallback (e.g., seeded/migrated records)
    if (isSafeHttpsUrl(storedRef)) {
      return jsonOk({
        url: storedRef,
        tcNumber: record.tcNumber,
        expiresInSec: null,
      });
    }

    return jsonError("Stored TC file reference is invalid", 400);
  } catch (err) {
    console.error("GET TC private file error:", err);
    return jsonError("Failed to generate TC download link", 500);
  }
}