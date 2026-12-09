// lib/url-helpers.ts
export const ROOT_DOMAIN =
  process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000";

export const PROTOCOL = ROOT_DOMAIN.startsWith("localhost") ? "http" : "https";

export function normalizeDomainHost(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .split("/")[0]
    .trim()
    .toLowerCase();
}

export function buildLiveSiteUrl(options: {
  slug?: string | null;
  customDomain?: string | null;
  path?: string;
}): { href: string; label: string } | null {
  const cleanHost = normalizeDomainHost(options.customDomain);
  const cleanPath = options.path
    ? `/${options.path.replace(/^\/+/, "")}`
    : "";

  if (cleanHost) {
    const scheme =
      cleanHost.startsWith("localhost") || cleanHost.startsWith("127.0.0.1")
        ? "http"
        : "https";
    return {
      href: `${scheme}://${cleanHost}${cleanPath}`,
      label: `${cleanHost}${cleanPath}`,
    };
  }

  const trimmedSlug = options.slug?.trim();
  if (trimmedSlug) {
    const encodedSlug = encodeURIComponent(trimmedSlug);
    return {
      href: `${PROTOCOL}://${ROOT_DOMAIN}/${encodedSlug}${cleanPath}`,
      label: `${ROOT_DOMAIN}/${trimmedSlug}${cleanPath}`,
    };
  }

  return null;
}