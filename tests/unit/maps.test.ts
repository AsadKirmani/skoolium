import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveGoogleMapEmbedUrl } from "@/lib/maps";

function createMockRedirect(location: string | null, status = 302) {
  const cancel = vi.fn().mockResolvedValue(undefined);
  const headers = new Headers();
  if (location !== null) headers.set("location", location);
  const response = {
    status,
    headers,
    body: { cancel },
  } as unknown as Response;

  return { response, cancel };
}

describe("resolveGoogleMapEmbedUrl", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns empty string for empty or whitespace input without fetching", async () => {
    expect(await resolveGoogleMapEmbedUrl("")).toBe("");
    expect(await resolveGoogleMapEmbedUrl("   ")).toBe("");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    "https://www.google.com/maps/embed?pb=123",
    "https://www.google.com/maps/embed/v1/place?key=abc&q=Pune",
    "https://maps.google.com/maps?q=School&output=embed",
  ])("returns direct official embed URL %s without fetching", async (url) => {
    expect(await resolveGoogleMapEmbedUrl(url)).toBe(url);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("extracts valid iframe embed URLs and rejects invalid iframe variants", async () => {
    expect(
      await resolveGoogleMapEmbedUrl(
        '<iframe src="https://www.google.com/maps/embed?pb=123" width="600"></iframe>',
      ),
    ).toBe("https://www.google.com/maps/embed?pb=123");

    expect(
      await resolveGoogleMapEmbedUrl(
        "<iframe src='https://maps.google.com/maps?q=School&output=embed'></iframe>",
      ),
    ).toBe("https://maps.google.com/maps?q=School&output=embed");

    for (const badIframe of [
      '<iframe src="https://maps.google.com/maps?q=School"></iframe>',
      '<iframe src="https://www.google.com/search?q=school"></iframe>',
      '<iframe src="https://user:pass@www.google.com/maps/embed?pb=1"></iframe>',
      '<iframe src="https://www.google.com:8443/maps/embed?pb=1"></iframe>',
      '<iframe src="https://www.google.com/maps/embed?pb=1 foo"></iframe>',
      '<iframe data-src="https://www.google.com/maps/embed?pb=1"></iframe>',
      '<iframe src="https://www.google.com/maps/embed?pb=1" src="https://evil.com"></iframe>',
      '<iframe src="https://www.google.com/maps/embed?pb=1"></iframe><script>alert(1)</script>',
      '<script src="https://www.google.com/maps/embed?pb=1"></script>',
      '<img src="https://www.google.com/maps/embed?pb=1">',
    ]) {
      expect(await resolveGoogleMapEmbedUrl(badIframe)).toBeNull();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("prefers exact pin (!3d/!4d) over viewport (@lat,lng) and decodes place label", async () => {
    const resolved = await resolveGoogleMapEmbedUrl(
      "https://www.google.com/maps/place/Green+Valley+School/@18.5000,73.8000,15z/data=!3d18.5204!4d73.8567",
    );

    expect(resolved).not.toBeNull();
    const parsed = new URL(resolved!);
    expect(`${parsed.origin}${parsed.pathname}`).toBe(
      "https://maps.google.com/maps",
    );
    expect(parsed.searchParams.get("q")).toBe("Green Valley School");
    expect(parsed.searchParams.get("ll")).toBe("18.5204,73.8567");
    expect(parsed.searchParams.get("z")).toBe("17");
    expect(parsed.searchParams.get("output")).toBe("embed");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("falls back to viewport coords, negative lat/lng, and coord label on bad encoding", async () => {
    const resolved = await resolveGoogleMapEmbedUrl(
      "https://www.google.com/maps/place/%E0%A4%A/@-33.8688,151.2093,15z",
    );

    expect(resolved).not.toBeNull();
    const parsed = new URL(resolved!);
    expect(parsed.searchParams.get("q")).toBe("-33.8688,151.2093");
    expect(parsed.searchParams.get("ll")).toBe("-33.8688,151.2093");
  });

  it.each([
    "https://www.google.com/maps/place/School",
    "https://www.google.com/maps/@95.0000,73.8000,15z",
    "https://www.google.com/maps/@18.5000,190.0000,15z",
    "https://www.google.com/search?q=@18.5204,73.8567",
    "https://user:pass@www.google.com/maps/@18.5204,73.8567,15z",
    "https://www.google.com:8443/maps/@18.5204,73.8567,15z",
    "http://www.google.com/maps/@18.5204,73.8567,15z",
    "https://goo.gl/notmaps",
    "https://maps.app.goo.gl/",
    "https://evil.com/maps/@18.5204,73.8567,15z",
  ])("rejects unsupported or unsafe direct URL %s without fetching", async (url) => {
    expect(await resolveGoogleMapEmbedUrl(url)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("resolves short link redirects manually, cancels bodies, and succeeds on the 4th hop", async () => {
    const hop1 = createMockRedirect("https://maps.app.goo.gl/hop2");
    const hop2 = createMockRedirect("/hop3");
    const hop3 = createMockRedirect("https://goo.gl/maps/hop4");
    const hop4 = createMockRedirect(
      "https://www.google.com/maps/place/City+School/@26.8467,80.9462,17z",
    );

    fetchMock
      .mockResolvedValueOnce(hop1.response)
      .mockResolvedValueOnce(hop2.response)
      .mockResolvedValueOnce(hop3.response)
      .mockResolvedValueOnce(hop4.response);

    const resolved = await resolveGoogleMapEmbedUrl(
      "https://maps.app.goo.gl/hop1",
    );

    expect(resolved).not.toBeNull();
    const parsed = new URL(resolved!);
    expect(parsed.searchParams.get("q")).toBe("City School");
    expect(parsed.searchParams.get("ll")).toBe("26.8467,80.9462");
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls[0][1]?.redirect).toBe("manual");
    expect(hop1.cancel).toHaveBeenCalledTimes(1);
    expect(hop4.cancel).toHaveBeenCalledTimes(1);
  });

  it("stops after 4 short-link hops and blocks SSRF, non-3xx, and missing Location headers", async () => {
    // 4 hops all staying on short-link host -> null
    for (let i = 0; i < 4; i++) {
      fetchMock.mockResolvedValueOnce(
        createMockRedirect(`https://maps.app.goo.gl/loop${i + 1}`).response,
      );
    }
    expect(
      await resolveGoogleMapEmbedUrl("https://maps.app.goo.gl/loop0"),
    ).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(4);

    // SSRF redirect target -> blocked immediately
    fetchMock.mockReset();
    fetchMock.mockResolvedValueOnce(
      createMockRedirect("https://169.254.169.254/latest/meta-data").response,
    );
    expect(
      await resolveGoogleMapEmbedUrl("https://maps.app.goo.gl/ssrf"),
    ).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 200 OK with Location header -> rejected
    fetchMock.mockReset();
    fetchMock.mockResolvedValueOnce(
      createMockRedirect(
        "https://www.google.com/maps/@18.5204,73.8567,15z",
        200,
      ).response,
    );
    expect(
      await resolveGoogleMapEmbedUrl("https://maps.app.goo.gl/status200"),
    ).toBeNull();

    // 302 without Location header -> rejected
    fetchMock.mockReset();
    fetchMock.mockResolvedValueOnce(createMockRedirect(null, 302).response);
    expect(
      await resolveGoogleMapEmbedUrl("https://maps.app.goo.gl/nolocation"),
    ).toBeNull();
  });
});