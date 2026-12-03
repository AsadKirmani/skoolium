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

export function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const hostname = req.headers.get("host") || ROOT_DOMAIN;
  const pathname = url.pathname;

  // Admin & Super-Admin routes ko rewrite mat karo
  if (pathname.startsWith("/admin") || pathname.startsWith("/super-admin")) {
    return NextResponse.next();
  }

  // Root domain (e.g. localhost:3000 ya yourcms.com) -> SaaS landing ya /admin
  if (hostname === ROOT_DOMAIN || hostname === `www.${ROOT_DOMAIN}`) {
    return NextResponse.next();
  }

  // Subdomain extract karo (e.g. greenvalley.localhost:3000 -> greenvalley)
  // Ya custom domain (e.g. jjcskhairabad.in -> jjcskhairabad.in)
  const isSubdomain = hostname.endsWith(`.${ROOT_DOMAIN}`);
  const tenantKey = isSubdomain
    ? hostname.replace(`.${ROOT_DOMAIN}`, "")
    : hostname.replace(/^www\./, "");

  // Internally rewrite to app/[domain]/...
  return NextResponse.rewrite(new URL(`/${tenantKey}${pathname}${url.search}`, req.url));
}