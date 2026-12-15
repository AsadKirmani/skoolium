import { expect, test } from "@playwright/test";

const PASSWORD = process.env.QA_PASSWORD || "daabd789ff4ygye34ffd";
const ADMIN_A = process.env.QA_A_ADMIN || "adminA@test.local";
const ADMIN_B = process.env.QA_B_ADMIN || "adminB@test.local";
const SLUG_A = process.env.QA_SLUG_A || "greenvalley";

test.describe("CMS Lifecycle & Multi-Tenant Isolation", () => {
  test("publishes notice to public site, hides from Tenant B, and unpublishes cleanly", async ({
    browser,
  }) => {
    const markerTitle = `E2E Annual Sports Day ${Date.now()}`;
    let createdNoticeId: string | null = null;

    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();

    try {
      // 1. Login as School A Admin
      await pageA.goto("/login");
      await pageA.getByLabel("Work Email").fill(ADMIN_A);
      await pageA.getByLabel("Password", { exact: true }).fill(PASSWORD);
      await pageA
        .getByRole("button", { name: /sign in to workspace/i })
        .click();
      await expect(pageA).toHaveURL(/\/admin/, { timeout: 25_000 });

      // 2. Create draft notice & verify it stays hidden on the public page
      const createRes = await pageA.request.post("/api/admin/notices", {
        data: {
          title: markerTitle,
          noticeDate: "2026-12-20",
        },
      });
      expect(createRes.status()).toBe(201);
      const createdBody = await createRes.json();
      createdNoticeId =
        createdBody?.notice?.id ?? createdBody?.data?.id ?? createdBody?.id;
      expect(createdNoticeId).toBeTruthy();

      await pageA.goto(`/${SLUG_A}#notices`);
      await expect(pageA.getByText(markerTitle)).toHaveCount(0);

      // 3. Publish notice and reload to fetch fresh server-rendered HTML
      const publishRes = await pageA.request.patch("/api/admin/notices", {
        data: { id: createdNoticeId, isPublished: true },
      });
      expect(publishRes.status()).toBe(200);

      await pageA.reload();
      await expect(pageA.getByText(markerTitle)).toBeVisible();

      // 4. Open isolated browser context for School B Admin and verify tenant isolation
      const contextB = await browser.newContext();
      const pageB = await contextB.newPage();
      try {
        await pageB.goto("/login");
        await pageB.getByLabel("Work Email").fill(ADMIN_B);
        await pageB.getByLabel("Password", { exact: true }).fill(PASSWORD);
        await pageB
          .getByRole("button", { name: /sign in to workspace/i })
          .click();
        await expect(pageB).toHaveURL(/\/admin/, { timeout: 25_000 });

        await pageB.goto("/admin/cms/notices");
        await expect(pageB.getByText(markerTitle)).toHaveCount(0);
      } finally {
        await contextB.close();
      }

      // 5. Unpublish notice and reload to verify it disappears from the public page
      const unpublishRes = await pageA.request.patch("/api/admin/notices", {
        data: { id: createdNoticeId, isPublished: false },
      });
      expect(unpublishRes.status()).toBe(200);

      await pageA.reload();
      await expect(pageA.getByText(markerTitle)).toHaveCount(0);
    } finally {
      if (createdNoticeId) {
        await pageA.request
          .delete(`/api/admin/notices?id=${createdNoticeId}`)
          .catch(() => {});
      }
      await contextA.close();
    }
  });
});
