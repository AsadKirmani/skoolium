import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildLiveSiteUrl,
  isValidCustomDomain,
  normalizeDomainHost,
  PROTOCOL,
  ROOT_DOMAIN,
} from "@/lib/url-helpers";

describe("isValidCustomDomain", () => {
  it.each([
    "stxaviers.in",
    "www.dps-lucknow.edu.in",
    "  StXaviers.IN  ",
    "a.co",
    "school.xn--h2brj9c",
    `${"a".repeat(63)}.com`,
  ])("accepts valid custom domain %j", (domain) => {
    expect(isValidCustomDomain(domain)).toBe(true);
  });

  it.each<string | null | undefined>([
    "",
    "   ",
    null,
    undefined,
    "https://stxaviers.in",
    "stxaviers.in/about",
    "stxaviers.in?a=1",
    "stxaviers.in#top",
    "stxaviers.in:443",
    "user@stxaviers.in",
    "st xaviers.in",
    "stxaviers.in\\path",
    "stxaviers.in.",
    "localhost",
    "127.0.0.1",
    "192.168.1.1",
    "stxaviers.123",
    "school.a",
    "-bad.com",
    "bad-.com",
    "a..b.com",
    `${"a".repeat(64)}.com`,
    `${"a".repeat(250)}.com`,
  ])("rejects invalid custom domain %j", (domain) => {
    expect(isValidCustomDomain(domain)).toBe(false);
  });
});

describe("normalizeDomainHost", () => {
  it.each<[string, string]>([
    ["https://StXaviers.IN/about?x=1#top", "stxaviers.in"],
    ["http://dps.edu.in./", "dps.edu.in"],
    ["localhost:3000", "localhost:3000"],
    ["LOCALHOST:3000/greenvalley", "localhost:3000"],
    ["greenvalley.localhost:3000", "greenvalley.localhost:3000"],
    ["127.0.0.1:3000", "127.0.0.1:3000"],
    ["stxaviers.in:443", "stxaviers.in:443"],
  ])("normalizes %j to %j", (input, expected) => {
    expect(normalizeDomainHost(input)).toBe(expected);
  });

  it.each<string | null | undefined>([
    null,
    undefined,
    "",
    "   ",
    "ftp://stxaviers.in",
    "javascript:alert(1)",
    "https://user:pass@stxaviers.in",
    "https://stxaviers.in:0",
    "https://stxaviers.in:65536",
    "https://stxaviers.in:80:90",
    "not a domain",
    "stxaviers.in\\evil",
    "bad..domain.com",
    ".localhost",
  ])("returns empty string for invalid host %j", (input) => {
    expect(normalizeDomainHost(input)).toBe("");
  });
});

describe("buildLiveSiteUrl", () => {
  it("uses https for custom domains and normalizes leading slashes on path", () => {
    expect(
      buildLiveSiteUrl({
        slug: "greenvalley",
        customDomain: "StXaviers.IN",
        path: "///admissions",
      }),
    ).toEqual({
      href: "https://stxaviers.in/admissions",
      label: "stxaviers.in/admissions",
    });
  });

  it.each([
    "localhost:3000",
    "127.0.0.1:3000",
    "school.localhost:3000",
  ])("uses http only for true local dev host %s", (customDomain) => {
    expect(buildLiveSiteUrl({ customDomain })).toEqual({
      href: `http://${customDomain}`,
      label: customDomain,
    });
  });

  it.each(["localhost.evil.com", "127.0.0.1.evil.com"])(
    "does not downgrade spoofed host %s to http",
    (customDomain) => {
      expect(buildLiveSiteUrl({ customDomain })).toEqual({
        href: `https://${customDomain}`,
        label: customDomain,
      });
    },
  );

  it("falls back to slug URL when customDomain is invalid and encodes slug in href", () => {
    expect(
      buildLiveSiteUrl({
        slug: " green valley ",
        customDomain: "javascript:alert(1)",
        path: "about",
      }),
    ).toEqual({
      href: `${PROTOCOL}://${ROOT_DOMAIN}/green%20valley/about`,
      label: `${ROOT_DOMAIN}/green valley/about`,
    });
  });

  it("returns null when neither valid customDomain nor slug is provided", () => {
    expect(buildLiveSiteUrl({})).toBeNull();
    expect(
      buildLiveSiteUrl({ slug: "   ", customDomain: "not a domain" }),
    ).toBeNull();
  });
});

describe("ROOT_DOMAIN and PROTOCOL env detection", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("selects https for prod and spoofed localhost prefixes, and http for localhost", async () => {
    vi.stubEnv("NEXT_PUBLIC_ROOT_DOMAIN", "skoolium.in");
    vi.resetModules();
    const prod = await import("@/lib/url-helpers");
    expect(prod.ROOT_DOMAIN).toBe("skoolium.in");
    expect(prod.PROTOCOL).toBe("https");

    vi.stubEnv("NEXT_PUBLIC_ROOT_DOMAIN", "localhost.evil.com");
    vi.resetModules();
    const spoofed = await import("@/lib/url-helpers");
    expect(spoofed.PROTOCOL).toBe("https");

    vi.stubEnv("NEXT_PUBLIC_ROOT_DOMAIN", "localhost:3000");
    vi.resetModules();
    const dev = await import("@/lib/url-helpers");
    expect(dev.PROTOCOL).toBe("http");
  });
});