import { NextRequest, NextResponse } from "next/server";
import { ROOT_DOMAIN } from "@/lib/url-helpers";

export const config = {
  matcher: [
    /*
     * Skip Next.js internals, static files, and API routes
     */
    "/((?!api/|_next/|_static/|_vercel|images/|[\\w-]+\\.\\w+).*)",
  ],
};

function getRequestHost(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-host");
  return (forwarded || req.headers.get("host") || ROOT_DOMAIN)
    .split(",")[0]
    .trim()
    .toLowerCase();
}

function isLocalHost(host: string): boolean {
  return (
    host === "localhost" ||
    host.startsWith("localhost:") ||
    host === "127.0.0.1" ||
    host.startsWith("127.0.0.1:")
  );
}

function isRootDomainHost(host: string): boolean {
  return (
    host === ROOT_DOMAIN || host === `www.${ROOT_DOMAIN}` || isLocalHost(host)
  );
}

export function proxy(req: NextRequest) {
  const url = req.nextUrl;
  const hostname = getRequestHost(req);
  const pathname = url.pathname;

  const requestHeaders = new Headers(req.headers);
  requestHeaders.delete("x-tenant-prefix");

  // Custom domain / subdomain par /super-admin completely block karo
  if (pathname.startsWith("/super-admin") && !isRootDomainHost(hostname)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // Admin, Super-Admin, Login routes ko rewrite mat karo
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/super-admin") ||
    pathname.startsWith("/login")
  ) {
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  // 1. Root domain ya local dev host (e.g. skoolium.kidrauhl.in ya localhost:3000)
  if (isRootDomainHost(hostname)) {
    if (pathname === "/") {
      return NextResponse.next({
        request: { headers: requestHeaders },
      });
    }

    const firstSegment = pathname.split("/")[1] || "";
    requestHeaders.set(
      "x-tenant-prefix",
      firstSegment ? `/${firstSegment}` : "",
    );

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  // 2. Subdomain ya Custom Domain (e.g. greenvalley.skoolium.kidrauhl.in ya stxaviers.in)
  const isSubdomain = hostname.endsWith(`.${ROOT_DOMAIN}`);
  const tenantKey = isSubdomain
    ? hostname.slice(0, -`.${ROOT_DOMAIN}`.length)
    : hostname.replace(/^www\./, "");

  requestHeaders.set("x-tenant-prefix", "");

  return NextResponse.rewrite(
    new URL(`/${tenantKey}${pathname}${url.search}`, req.url),
    {
      request: { headers: requestHeaders },
    },
  );
}
