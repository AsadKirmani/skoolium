import { NextResponse } from "next/server";
import { z } from "zod";

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
} as const;

const uuidSchema = z.string().uuid();

export function jsonOk<T>(
  data: T,
  status = 200,
  extraHeaders?: HeadersInit,
) {
  return NextResponse.json(data, {
    status,
    headers: {
      ...NO_STORE_HEADERS,
      ...(extraHeaders ?? {}),
    },
  });
}

export function jsonError(
  message: string,
  status = 400,
  extraHeaders?: HeadersInit,
) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        ...NO_STORE_HEADERS,
        ...(extraHeaders ?? {}),
      },
    },
  );
}

export async function parseJsonBody(
  req: Request,
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    const data: unknown = await req.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: jsonError("Invalid JSON payload", 400),
    };
  }
}

export function parseUuid(
  value: unknown,
  label = "ID",
): { ok: true; id: string } | { ok: false; response: NextResponse } {
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) {
    return {
      ok: false,
      response: jsonError(`Invalid ${label}`, 400),
    };
  }
  return { ok: true, id: parsed.data };
}

/**
 * Supports DELETE requests passing either JSON `{ id }` or `?id=<uuid>`.
 */
export async function parseDeleteId(
  req: Request,
  label = "record ID",
): Promise<{ ok: true; id: string } | { ok: false; response: NextResponse }> {
  const body = await req.json().catch(() => null);
  const queryId = new URL(req.url).searchParams.get("id");

  const rawId =
    body && typeof body === "object" && "id" in body
      ? (body as { id?: unknown }).id
      : queryId;

  return parseUuid(rawId, label);
}

/**
 * Shared protocol guard for attachment/image/syllabus URLs:
 * allows only https:// URLs or single-slash relative /paths.
 */
export const safeAssetUrlSchema = z
  .string()
  .trim()
  .max(500, "URL is too long")
  .refine(
    (val) => {
      if (val.startsWith("/")) return !val.startsWith("//");
      try {
        return new URL(val).protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid https:// URL or relative /path" },
  );

export const UPLOAD_POLICY = {
  image: {
    maxBytes: 5 * 1024 * 1024, // 5 MB
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"] as const,
  },
  document: {
    maxBytes: 10 * 1024 * 1024, // 10 MB
    allowedMimeTypes: ["application/pdf"] as const,
  },
} as const;