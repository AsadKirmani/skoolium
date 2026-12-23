import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UploadPurpose } from "@/lib/storage";

const hoisted = vi.hoisted(() => {
  const sendMock = vi.fn().mockResolvedValue({});
  const getSignedUrlMock = vi
    .fn()
    .mockResolvedValue("https://r2.example.com/signed-url");
  const s3CtorMock = vi.fn();

  class MockS3Client {
    send = sendMock;
    constructor(config: unknown) {
      s3CtorMock(config);
    }
  }

  class MockPutObjectCommand {
    constructor(public input: Record<string, unknown>) {}
  }

  class MockGetObjectCommand {
    constructor(public input: Record<string, unknown>) {}
  }

  class MockDeleteObjectCommand {
    constructor(public input: Record<string, unknown>) {}
  }

  return {
    sendMock,
    getSignedUrlMock,
    s3CtorMock,
    MockS3Client,
    MockPutObjectCommand,
    MockGetObjectCommand,
    MockDeleteObjectCommand,
  };
});

vi.mock("@aws-sdk/client-s3", () => ({
  S3Client: hoisted.MockS3Client,
  PutObjectCommand: hoisted.MockPutObjectCommand,
  GetObjectCommand: hoisted.MockGetObjectCommand,
  DeleteObjectCommand: hoisted.MockDeleteObjectCommand,
}));

vi.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: hoisted.getSignedUrlMock,
}));

const STORAGE_ENV_KEYS = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_PUBLIC_BUCKET",
  "R2_PRIVATE_BUCKET",
  "R2_PUBLIC_BASE_URL",
] as const;

const DEFAULT_ENV: Record<(typeof STORAGE_ENV_KEYS)[number], string> = {
  R2_ACCOUNT_ID: "acct-123",
  R2_ACCESS_KEY_ID: "key-123",
  R2_SECRET_ACCESS_KEY: "secret-123",
  R2_PUBLIC_BUCKET: "skoolium-public",
  R2_PRIVATE_BUCKET: "skoolium-private",
  R2_PUBLIC_BASE_URL: "https://cdn.skoolium.in/",
};

async function loadStorage(overrides?: Record<string, string | undefined>) {
  vi.resetModules();
  for (const key of STORAGE_ENV_KEYS) {
    vi.stubEnv(key, DEFAULT_ENV[key]);
  }
  if (overrides) {
    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        vi.stubEnv(key, value);
      }
    }
  }
  return import("@/lib/storage");
}

describe("lib/storage", () => {
  beforeEach(() => {
    hoisted.sendMock.mockReset().mockResolvedValue({});
    hoisted.getSignedUrlMock
      .mockReset()
      .mockResolvedValue("https://r2.example.com/signed-url");
    hoisted.s3CtorMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("assertTenantObjectKey enforces valid schoolId, tenant prefix, and safe segments", async () => {
    const { assertTenantObjectKey } = await loadStorage();

    expect(() =>
      assertTenantObjectKey("school_1", "tenants/school_1/logo/abc.jpg"),
    ).not.toThrow();

    for (const badSchoolId of ["", "a/b", "school..", "a b", "x".repeat(101)]) {
      expect(() =>
        assertTenantObjectKey(badSchoolId, `tenants/${badSchoolId}/a.jpg`),
      ).toThrow("Invalid school ID");
    }

    for (const badKey of [
      "tenants/school_2/logo/abc.jpg",
      "tenants/school_1/",
      "tenants/school_1/logo/../secret.pdf",
      "tenants/school_1/logo/./abc.jpg",
      "tenants/school_1//logo/abc.jpg",
      "tenants/school_1/logo/a\\b.jpg",
      "tenants/school_1/logo/a\nb.jpg",
      "tenants/school_1/logo/a\u0000b.jpg",
      "tenants/school_1/logo/",
    ]) {
      expect(() => assertTenantObjectKey("school_1", badKey)).toThrow(
        "Object key does not belong to this tenant",
      );
    }
  });

  it("createPresignedUpload creates scoped public image and private TC PDF uploads", async () => {
    const { createPresignedUpload } = await loadStorage({
      R2_PUBLIC_BASE_URL: "https://cdn.skoolium.in///",
    });

    const logoResult = await createPresignedUpload({
      schoolId: "school-1",
      purpose: "logo",
      contentType: "image/jpeg",
      sizeBytes: 1024,
    });

    expect(logoResult.uploadUrl).toBe("https://r2.example.com/signed-url");
    expect(logoResult.expiresInSec).toBe(60);
    expect(logoResult.objectKey).toMatch(
      /^tenants\/school-1\/logo\/[0-9a-f-]{36}\.jpg$/,
    );
    expect(logoResult.publicUrl).toBe(
      `https://cdn.skoolium.in/${logoResult.objectKey}`,
    );

    const logoCmd = hoisted.getSignedUrlMock.mock.calls[0][1] as {
      input: Record<string, unknown>;
    };
    expect(logoCmd.input).toEqual({
      Bucket: "skoolium-public",
      Key: logoResult.objectKey,
      ContentType: "image/jpeg",
      ContentLength: 1024,
      CacheControl: "public, max-age=31536000, immutable",
    });

    // Private TC upload works even without R2_PUBLIC_BASE_URL
    const storageNoPublicBase = await loadStorage({
      R2_PUBLIC_BASE_URL: undefined,
    });
    const tcResult = await storageNoPublicBase.createPresignedUpload({
      schoolId: "school-1",
      purpose: "tc",
      contentType: "application/pdf",
      sizeBytes: 10 * 1024 * 1024,
    });

    expect(tcResult.publicUrl).toBeNull();
    expect(tcResult.objectKey).toMatch(
      /^tenants\/school-1\/tc\/[0-9a-f-]{36}\.pdf$/,
    );
    const tcCmd = hoisted.getSignedUrlMock.mock.calls[1][1] as {
      input: Record<string, unknown>;
    };
    expect(tcCmd.input).toEqual({
      Bucket: "skoolium-private",
      Key: tcResult.objectKey,
      ContentType: "application/pdf",
      ContentLength: 10 * 1024 * 1024,
      CacheControl: "private, no-store",
    });
  });

  it("createPresignedUpload rejects invalid schoolId, purpose, MIME mismatch, size bounds, and missing env", async () => {
    const { createPresignedUpload } = await loadStorage();

    await expect(
      createPresignedUpload({
        schoolId: "bad/id",
        purpose: "logo",
        contentType: "image/png",
        sizeBytes: 100,
      }),
    ).rejects.toThrow("Invalid school ID");

    await expect(
      createPresignedUpload({
        schoolId: "school-1",
        purpose: "toString" as UploadPurpose,
        contentType: "image/png",
        sizeBytes: 100,
      }),
    ).rejects.toThrow("Unsupported upload purpose");

    await expect(
      createPresignedUpload({
        schoolId: "school-1",
        purpose: "logo",
        contentType: "application/pdf",
        sizeBytes: 100,
      }),
    ).rejects.toThrow("Unsupported MIME type for logo");

    await expect(
      createPresignedUpload({
        schoolId: "school-1",
        purpose: "tc",
        contentType: "image/jpeg",
        sizeBytes: 100,
      }),
    ).rejects.toThrow("Unsupported MIME type for tc");

    for (const badSize of [0, -1, 100.5, 5 * 1024 * 1024 + 1]) {
      await expect(
        createPresignedUpload({
          schoolId: "school-1",
          purpose: "logo",
          contentType: "image/png",
          sizeBytes: badSize,
        }),
      ).rejects.toThrow(
        `File size must be between 1 and ${5 * 1024 * 1024} bytes`,
      );
    }

    const missingAccount = await loadStorage({ R2_ACCOUNT_ID: undefined });
    await expect(
      missingAccount.createPresignedUpload({
        schoolId: "school-1",
        purpose: "logo",
        contentType: "image/png",
        sizeBytes: 100,
      }),
    ).rejects.toThrow("Missing required storage env var: R2_ACCOUNT_ID");
  });

  it("caches S3Client across calls with expected R2 config", async () => {
    const { createPresignedUpload } = await loadStorage();

    await createPresignedUpload({
      schoolId: "school-1",
      purpose: "gallery",
      contentType: "image/webp",
      sizeBytes: 512,
    });
    await createPresignedUpload({
      schoolId: "school-1",
      purpose: "notice",
      contentType: "application/pdf",
      sizeBytes: 2048,
    });

    expect(hoisted.s3CtorMock).toHaveBeenCalledTimes(1);
    expect(hoisted.s3CtorMock).toHaveBeenCalledWith(
      expect.objectContaining({
        region: "auto",
        endpoint: "https://acct-123.r2.cloudflarestorage.com",
      }),
    );
  });

  it("createPrivateDownloadUrl enforces tenant key ownership and TTL bounds", async () => {
    const { createPrivateDownloadUrl } = await loadStorage();

    const url = await createPrivateDownloadUrl(
      "school-1",
      "tenants/school-1/tc/doc-1.pdf",
      300,
    );
    expect(url).toBe("https://r2.example.com/signed-url");

    const cmd = hoisted.getSignedUrlMock.mock.calls[0][1] as {
      input: Record<string, unknown>;
    };
    expect(cmd.input).toEqual({
      Bucket: "skoolium-private",
      Key: "tenants/school-1/tc/doc-1.pdf",
      ResponseContentDisposition: "inline",
    });
    expect(hoisted.getSignedUrlMock.mock.calls[0][2]).toEqual({
      expiresIn: 300,
    });

    await expect(
      createPrivateDownloadUrl("school-1", "tenants/school-2/tc/doc-1.pdf"),
    ).rejects.toThrow("Object key does not belong to this tenant");

    for (const badTtl of [0, -10, 12.5, 3601]) {
      await expect(
        createPrivateDownloadUrl(
          "school-1",
          "tenants/school-1/tc/doc-1.pdf",
          badTtl,
        ),
      ).rejects.toThrow("expiresInSec must be an integer between 1 and 3600");
    }
  });

  it("extractTenantPublicKey validates origin, base path, encoding, traversal, tenant, and purpose", async () => {
    const { extractTenantPublicKey } = await loadStorage({
      R2_PUBLIC_BASE_URL: "https://cdn.skoolium.in/assets/",
    });

    expect(
      extractTenantPublicKey(
        "school-1",
        "https://cdn.skoolium.in/assets/tenants/school-1/logo/a.jpg",
        "logo",
      ),
    ).toBe("tenants/school-1/logo/a.jpg");

    for (const badUrl of [
      null,
      undefined,
      "",
      "not-a-url",
      "https://evil.com/assets/tenants/school-1/logo/a.jpg",
      "https://cdn.skoolium.in/other/tenants/school-1/logo/a.jpg",
      "https://cdn.skoolium.in/assets/tenants/school-2/logo/a.jpg",
      "https://cdn.skoolium.in/assets/tenants/school-1/logo/%2e%2e/secret.jpg",
      "https://cdn.skoolium.in/assets/tenants/school-1/logo/%E0%A4%A.jpg",
      "https://cdn.skoolium.in/assets/tenants/school-1/logo/",
      "https://cdn.skoolium.in/assets/tenants/school-1/",
    ]) {
      expect(extractTenantPublicKey("school-1", badUrl)).toBeNull();
    }

    expect(
      extractTenantPublicKey(
        "school-1",
        "https://cdn.skoolium.in/assets/tenants/school-1/logo/a.jpg",
        "gallery",
      ),
    ).toBeNull();
    expect(
      extractTenantPublicKey(
        "school-1",
        "https://cdn.skoolium.in/assets/tenants/school-1/logo/a.jpg",
        "toString" as UploadPurpose,
      ),
    ).toBeNull();
    expect(
      extractTenantPublicKey(
        "bad/school",
        "https://cdn.skoolium.in/assets/tenants/bad/school/logo/a.jpg",
      ),
    ).toBeNull();

    const noBase = await loadStorage({ R2_PUBLIC_BASE_URL: undefined });
    expect(
      noBase.extractTenantPublicKey(
        "school-1",
        "https://cdn.skoolium.in/assets/tenants/school-1/logo/a.jpg",
      ),
    ).toBeNull();
  });

  it("deleteTenantObject sends scoped DeleteObjectCommand and cleanupPublicAsset swallows errors safely", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { cleanupPublicAsset, deleteTenantObject } = await loadStorage();

    await deleteTenantObject(
      "school-1",
      "tenants/school-1/tc/a.pdf",
      "private",
    );
    const deleteCmd = hoisted.sendMock.mock.calls[0][0] as {
      input: Record<string, unknown>;
    };
    expect(deleteCmd.input).toEqual({
      Bucket: "skoolium-private",
      Key: "tenants/school-1/tc/a.pdf",
    });

    // External URL or wrong tenant is skipped without calling S3
    hoisted.sendMock.mockClear();
    await cleanupPublicAsset("school-1", "https://external.com/photo.jpg");
    await cleanupPublicAsset(
      "school-1",
      "https://cdn.skoolium.in/tenants/school-2/logo/a.jpg",
    );
    expect(hoisted.sendMock).not.toHaveBeenCalled();

    // Valid asset deletion failure is caught and warned
    hoisted.sendMock.mockRejectedValueOnce(new Error("R2 down"));
    await expect(
      cleanupPublicAsset(
        "school-1",
        "https://cdn.skoolium.in/tenants/school-1/logo/a.jpg",
        "logo",
      ),
    ).resolves.toBeUndefined();
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });
});
