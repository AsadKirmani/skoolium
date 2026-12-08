import { NextResponse } from "next/server";
import { clearSession } from "@/lib/auth";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function isSameOriginRequest(req: Request): boolean {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return false;
  }

  const origin = req.headers.get("origin");
  if (!origin) {
    return true;
  }

  const forwardedHost = req.headers.get("x-forwarded-host");
  const expectedHost = (
    forwardedHost?.split(",")[0] ||
    req.headers.get("host") ||
    ""
  )
    .toLowerCase()
    .trim();

  if (!expectedHost) {
    return true;
  }

  try {
    return new URL(origin).host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json(
      { error: "Cross-origin logout request rejected" },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  await clearSession();

  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
}
