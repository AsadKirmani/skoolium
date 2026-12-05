import { NextRequest, NextResponse } from "next/server";

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000";

export const config = {
  matcher: [
    /*
     * Skip Next.js internals, static files, and API routes
     */
    "/((?!api/|_next/|_static/|_vercel|images/|[\\w-]+\\.\\w+).*)",
  ],
};

export function proxy(req: NextRequest) {
  const url = req.nextUrl;
  const hostname = req.headers.get("host") || ROOT_DOMAIN;
  const pathname = url.pathname;

  // Admin, Super-Admin, Login routes ko rewrite mat karo
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/super-admin") ||
    pathname.startsWith("/login")
  ) {
    return NextResponse.next();
  }

  const requestHeaders = new Headers(req.headers);

  // 1. Root domain (e.g. skoolium.kidrauhl.in ya localhost:3000)
  if (hostname === ROOT_DOMAIN || hostname === `www.${ROOT_DOMAIN}`) {
    // Landing page "/" normal chalega
    if (pathname === "/") {
      return NextResponse.next();
    }

    // Path-based demo route (e.g. /greenvalley ya /greenvalley/academics)
    const firstSegment = pathname.split("/")[1];
    requestHeaders.set("x-tenant-prefix", firstSegment ? `/${firstSegment}` : "");

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  // 2. Subdomain ya Custom Domain (e.g. stxaviers.in)
  const isSubdomain = hostname.endsWith(`.${ROOT_DOMAIN}`);
  const tenantKey = isSubdomain
    ? hostname.replace(`.${ROOT_DOMAIN}`, "")
    : hostname.replace(/^www\./, "");

  requestHeaders.set("x-tenant-prefix", "");

  return NextResponse.rewrite(
    new URL(`/${tenantKey}${pathname}${url.search}`, req.url),
    {
      request: { headers: requestHeaders },
    },
  );
}
