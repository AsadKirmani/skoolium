export async function resolveGoogleMapEmbedUrl(
  input: string,
): Promise<string | null> {
  const raw = input.trim();
  if (!raw) return "";

  // 1. Poora <iframe> tag paste kiya ho toh src nikalo (100% exact Place ID)
  const iframeMatch = raw.match(/src=["']([^"']+)["']/i);
  const value = iframeMatch ? iframeMatch[1] : raw;

  // 2. Official Google Maps Embed URL (pb=...) -> as-is save karo
  if (value.startsWith("https://www.google.com/maps/embed")) {
    return value;
  }

  // 3. Share link (maps.app.goo.gl / google.com/maps) -> Exact Pin + Place Name
  if (value.startsWith("https://") || value.startsWith("http://")) {
    try {
      const parsed = new URL(value);
      const allowedHosts = [
        "maps.app.goo.gl",
        "goo.gl",
        "google.com",
        "www.google.com",
        "maps.google.com",
      ];
      if (!allowedHosts.includes(parsed.hostname)) return null;

      let finalUrl = value;
      if (
        parsed.hostname === "maps.app.goo.gl" ||
        parsed.hostname === "goo.gl"
      ) {
        const res = await fetch(value, { redirect: "follow" });
        finalUrl = res.url;
      }

      const pinMatch = finalUrl.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
      const placeMatch = finalUrl.match(/\/place\/([^/]+)/);

      // Dono mile: exact coordinates par lock + exact place name
      if (pinMatch && placeMatch) {
        return `https://maps.google.com/maps?q=${placeMatch[1]}&ll=${pinMatch[1]},${pinMatch[2]}&z=17&output=embed`;
      }

      // Sirf exact pin coordinates mile
      if (pinMatch) {
        return `https://maps.google.com/maps?q=${pinMatch[1]},${pinMatch[2]}&z=17&output=embed`;
      }

      return null;
    } catch {
      return null;
    }
  }

  // Plain text naam reject karo taaki random location pin na ho
  return null;
}