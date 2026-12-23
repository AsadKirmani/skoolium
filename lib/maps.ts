const SHORT_LINK_HOSTS = new Set(["maps.app.goo.gl", "goo.gl"]);
const IFRAME_TAG_REGEX = /^<iframe\b([^>]*)>\s*<\/iframe>$/i;
const IFRAME_SRC_ATTR_REGEX = /(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

function hasControlOrBackslash(val: string): boolean {
  for (let i = 0; i < val.length; i++) {
    const code = val.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function isValidGoogleMapsUrl(
  parsed: URL,
  mode: "iframe" | "direct",
): boolean {
  if (
    parsed.protocol !== "https:" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.port !== ""
  ) {
    return false;
  }

  const { hostname, pathname } = parsed;

  if (mode === "iframe") {
    if (hostname === "www.google.com") {
      return (
        pathname === "/maps/embed" || pathname.startsWith("/maps/embed/")
      );
    }
    if (hostname === "maps.google.com") {
      return (
        pathname.startsWith("/maps") &&
        parsed.searchParams.get("output") === "embed"
      );
    }
    return false;
  }

  if (hostname === "maps.app.goo.gl") {
    return pathname.length > 1;
  }
  if (hostname === "goo.gl") {
    return pathname.startsWith("/maps/");
  }
  if (hostname === "google.com" || hostname === "www.google.com") {
    return pathname === "/maps" || pathname.startsWith("/maps/");
  }
  if (hostname === "maps.google.com") {
    return (
      pathname === "/" || pathname === "/maps" || pathname.startsWith("/maps/")
    );
  }

  return false;
}

function normalizeOfficialEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    return isValidGoogleMapsUrl(parsed, "iframe") ? parsed.toString() : null;
  } catch {
    return null;
  }
}

async function resolveShortMapUrl(initialUrl: string): Promise<string | null> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop < 4; hop++) {
    let parsed: URL;
    try {
      parsed = new URL(currentUrl);
    } catch {
      return null;
    }

    if (!isValidGoogleMapsUrl(parsed, "direct")) {
      return null;
    }

    if (!SHORT_LINK_HOSTS.has(parsed.hostname)) {
      return currentUrl;
    }

    const res = await fetch(currentUrl, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });

    // Cancel body download immediately; we only need the Location header
    await res.body?.cancel().catch(() => {});

    if (res.status < 300 || res.status >= 400) {
      return null;
    }

    const location = res.headers.get("location");
    if (!location) return null;

    currentUrl = new URL(location, currentUrl).toString();
  }

  // Handle a valid final destination reached on the 4th redirect hop
  try {
    const finalParsed = new URL(currentUrl);
    if (
      !isValidGoogleMapsUrl(finalParsed, "direct") ||
      SHORT_LINK_HOSTS.has(finalParsed.hostname)
    ) {
      return null;
    }
    return currentUrl;
  } catch {
    return null;
  }
}

export async function resolveGoogleMapEmbedUrl(
  input: string,
): Promise<string | null> {
  const raw = input.trim();
  if (!raw) return "";

  const iframeMatch = raw.match(IFRAME_TAG_REGEX);
  let value = raw;

  if (iframeMatch) {
    const srcMatches = Array.from(iframeMatch[1].matchAll(IFRAME_SRC_ATTR_REGEX));
    if (srcMatches.length !== 1) return null;

    value = (srcMatches[0][1] ?? srcMatches[0][2] ?? "").trim();
    if (!value || hasControlOrBackslash(value) || /\s/.test(value)) {
      return null;
    }

    return normalizeOfficialEmbedUrl(value);
  }

  if (hasControlOrBackslash(value) || /[\s<>]/.test(value)) {
    return null;
  }

  // Direct official Google Maps Embed URL
  const officialEmbed = normalizeOfficialEmbedUrl(value);
  if (officialEmbed) {
    return officialEmbed;
  }

  // Google Maps Share Link -> resolve safely and build embed URL
  try {
    const parsed = new URL(value);
    if (!isValidGoogleMapsUrl(parsed, "direct")) {
      return null;
    }

    const finalUrl = SHORT_LINK_HOSTS.has(parsed.hostname)
      ? await resolveShortMapUrl(value)
      : value;

    if (!finalUrl) return null;

    const resolvedParsed = new URL(finalUrl);
    if (!isValidGoogleMapsUrl(resolvedParsed, "direct")) {
      return null;
    }

    // Prefer exact place pin (!3d<lat>!4d<lng>), fallback to viewport (@<lat>,<lng>)
    const pinMatch =
      finalUrl.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ??
      finalUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);

    if (!pinMatch) return null;

    const lat = Number(pinMatch[1]);
    const lng = Number(pinMatch[2]);
    if (!isValidLatLng(lat, lng)) return null;

    const placeMatch = finalUrl.match(/\/place\/([^/?#]+)/);
    let placeLabel = `${lat},${lng}`;
    if (placeMatch?.[1]) {
      try {
        placeLabel = decodeURIComponent(placeMatch[1].replace(/\+/g, " "));
      } catch {
        placeLabel = `${lat},${lng}`;
      }
    }

    const params = new URLSearchParams({
      q: placeLabel,
      ll: `${lat},${lng}`,
      z: "17",
      output: "embed",
    });

    return `https://maps.google.com/maps?${params.toString()}`;
  } catch {
    return null;
  }
}