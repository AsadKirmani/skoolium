const ALLOWED_MAP_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "google.com",
  "www.google.com",
  "maps.google.com",
]);

const SHORT_LINK_HOSTS = new Set(["maps.app.goo.gl", "goo.gl"]);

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

function normalizeOfficialEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.protocol === "https:" &&
      parsed.hostname === "www.google.com" &&
      (parsed.pathname === "/maps/embed" ||
        parsed.pathname.startsWith("/maps/embed/"))
    ) {
      return parsed.toString();
    }
    return null;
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

    if (
      parsed.protocol !== "https:" ||
      !ALLOWED_MAP_HOSTS.has(parsed.hostname)
    ) {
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

    const location = res.headers.get("location");
    if (!location) return null;

    currentUrl = new URL(location, currentUrl).toString();
  }

  return null;
}

export async function resolveGoogleMapEmbedUrl(
  input: string,
): Promise<string | null> {
  const raw = input.trim();
  if (!raw) return "";

  // 1. Extract src if full <iframe> embed HTML was pasted
  const iframeMatch = raw.match(/src=["']([^"']+)["']/i);
  const value = (iframeMatch ? iframeMatch[1] : raw).trim();

  // 2. Official Google Maps Embed URL (strict host + pathname check)
  const officialEmbed = normalizeOfficialEmbedUrl(value);
  if (officialEmbed) {
    return officialEmbed;
  }

  // 3. Google Maps Share Link -> resolve safely and build embed URL
  try {
    const parsed = new URL(value);
    if (
      parsed.protocol !== "https:" ||
      !ALLOWED_MAP_HOSTS.has(parsed.hostname)
    ) {
      return null;
    }

    const finalUrl = SHORT_LINK_HOSTS.has(parsed.hostname)
      ? await resolveShortMapUrl(value)
      : value;

    if (!finalUrl) return null;

    const resolvedParsed = new URL(finalUrl);
    if (
      resolvedParsed.protocol !== "https:" ||
      !ALLOWED_MAP_HOSTS.has(resolvedParsed.hostname)
    ) {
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
