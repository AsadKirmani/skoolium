import { expect, test } from "@playwright/test";

const PASSWORD = process.env.QA_PASSWORD || "daabd789ff4ygye34ffd";
const ADMIN_A = process.env.QA_A_ADMIN || "adminA@test.local";
const CRM_A = process.env.QA_A_CRM || "crmA@test.local";

test.describe("Authentication & Session Lifecycle", () => {
  test("displays validation alert on invalid password", async ({ page }) => {
    await page.goto("/login");

    await page.getByLabel("Work Email").fill(`wrong-${Date.now()}@test.local`);
    await page
      .getByLabel("Password", { exact: true })
      .fill("WrongPassword#2026");
    await page.getByRole("button", { name: /sign in to workspace/i }).click();

    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("logs in school admin, persists across reload, and logs out cleanly", async ({
    page,
  }) => {
    await page.goto("/login");

    await page.getByLabel("Work Email").fill(ADMIN_A);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: /sign in to workspace/i }).click();

    // Wait for /admin to finish loading before interacting with sidebar controls
    await expect(page).toHaveURL(/\/admin/, { timeout: 25_000 });

    await page.reload();
    await expect(page).toHaveURL(/\/admin/, { timeout: 25_000 });

    // Match the actual accessible name in the admin sidebar
    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  });

  test("blocks crm_manager from accessing CMS pages in browser", async ({
    page,
  }) => {
    await page.goto("/login");

    await page.getByLabel("Work Email").fill(CRM_A);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: /sign in to workspace/i }).click();

    await expect(page).toHaveURL(/\/admin/);

    await page.goto("/admin/cms/notices");
    await expect(page).not.toHaveURL(/\/admin\/cms\/notices/);
  });
});
