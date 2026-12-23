// lib/url-helpers.ts
const DOMAIN_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const TLD_REGEX = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/i;

function isLocalDevHost(host: string): boolean {
  const hostname = host.trim().toLowerCase().split(":")[0];
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".localhost")
  );
}

function hasValidPort(portStr: string): boolean {
  if (!/^\d{1,5}$/.test(portStr)) return false;
  const port = Number(portStr);
  return port >= 1 && port <= 65535;
}

/** Strict FQDN validator for school custom domains (no scheme, path, query, port, IP, or localhost). */
export function isValidCustomDomain(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 253) return false;
  if (/[/?#@:\s\\]/.test(trimmed) || trimmed.endsWith(".")) return false;

  const labels = trimmed.split(".");
  if (labels.length < 2) return false;
  if (!labels.every((label) => DOMAIN_LABEL_REGEX.test(label))) return false;

  return TLD_REGEX.test(labels[labels.length - 1]);
}

function isValidHostOrDevHost(hostWithOptionalPort: string): boolean {
  if (!hostWithOptionalPort || hostWithOptionalPort.length > 259) return false;
  const colonParts = hostWithOptionalPort.split(":");
  if (colonParts.length > 2) return false;

  const [hostname, port] = colonParts;
  if (!hostname || hostname.length > 253) return false;
  if (port !== undefined && !hasValidPort(port)) return false;

  if (hostname === "localhost" || hostname === "127.0.0.1") return true;
  if (hostname.endsWith(".localhost")) {
    const prefix = hostname.slice(0, -".localhost".length);
    return (
      prefix.length > 0 &&
      prefix.split(".").every((label) => DOMAIN_LABEL_REGEX.test(label))
    );
  }

  return isValidCustomDomain(hostname);
}

export const ROOT_DOMAIN =
  process.env.NEXT_PUBLIC_ROOT_DOMAIN || "localhost:3000";

export const PROTOCOL = isLocalDevHost(ROOT_DOMAIN) ? "http" : "https";

export function normalizeDomainHost(raw: string | null | undefined): string {
  if (!raw) return "";
  let value = raw.trim();
  if (!value) return "";

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    if (!/^https?:\/\//i.test(value)) return "";
    value = value.replace(/^https?:\/\//i, "");
  }

  const hostPart = value.split(/[/?#]/, 1)[0].trim().toLowerCase();
  if (!hostPart || hostPart.includes("@") || /[\s\\]/.test(hostPart)) {
    return "";
  }

  const normalized = hostPart.includes(":")
    ? hostPart
    : hostPart.replace(/\.$/, "");

  return isValidHostOrDevHost(normalized) ? normalized : "";
}

export function buildLiveSiteUrl(options: {
  slug?: string | null;
  customDomain?: string | null;
  path?: string;
}): { href: string; label: string } | null {
  const cleanHost = normalizeDomainHost(options.customDomain);
  const cleanPath = options.path ? `/${options.path.replace(/^\/+/, "")}` : "";

  if (cleanHost) {
    const scheme = isLocalDevHost(cleanHost) ? "http" : "https";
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
