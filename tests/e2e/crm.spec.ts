import { expect, test } from "@playwright/test";

const PASSWORD = process.env.QA_PASSWORD || "daabd789ff4ygye34ffd";
const CRM_A = process.env.QA_A_CRM || "crmA@test.local";
const SLUG_A = process.env.QA_SLUG_A || "greenvalley";

test.describe("Admission CRM End-to-End Workflow", () => {
  let createdEnquiryId: string | null = null;

  test.afterAll(async () => {
    if (!createdEnquiryId) return;
    try {
      const { controlDb, getTenantDb } =
        await import("../../lib/prisma/resolver");
      const school = await controlDb.orm.public.Schools.select(
        "tenantKey",
        "dbConnectionRef",
      )
        .where({ slug: SLUG_A })
        .first();

      if (!school?.dbConnectionRef) return;
      const tenantDb = getTenantDb(school.tenantKey, school.dbConnectionRef);

      await tenantDb.orm.public.EnquiryLogs.where({
        enquiryId: createdEnquiryId,
      })
        .delete()
        .catch(() => {});
      await tenantDb.orm.public.AdmissionEnquiries.where({
        id: createdEnquiryId,
      })
        .delete()
        .catch(() => {});
    } catch {
      // Ignore cleanup errors if DB connection is unavailable
    }
  });

  test("captures public enquiry, logs counselor follow-up, and persists after reload", async ({
    page,
    request,
  }) => {
    const studentName = `E2E Student ${Date.now()}`;
    const followUpRemark = `Parent confirmed campus visit for Saturday (${Date.now()})`;
    const syntheticIp = `10.255.${Math.floor(Math.random() * 250) + 1}.${Math.floor(Math.random() * 250) + 1}`;

    // 1. Submit public admission enquiry for School A
    const submitRes = await request.post("/api/public/enquiries", {
      headers: {
        Referer: `http://localhost:3000/${SLUG_A}/admissions`,
        "X-Vercel-Forwarded-For": syntheticIp,
      },
      data: {
        studentName,
        parentName: "Rakesh Sharma",
        phone: "9876512340",
        classApplyingFor: "Class 7",
        details: { previousSchool: "St. Mary's Convent" },
      },
    });
    expect(submitRes.status()).toBe(201);
    const submitJson = await submitRes.json();
    createdEnquiryId =
      submitJson?.enquiry?.id ?? submitJson?.data?.id ?? submitJson?.id ?? null;

    // 2. Login as School A CRM Manager
    await page.goto("/login");
    await page.getByLabel("Work Email").fill(CRM_A);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: /sign in to workspace/i }).click();
    await expect(page).toHaveURL(/\/admin/, { timeout: 25_000 });

    // 3. Navigate to Admissions CRM and wait for the destination URL before querying rows
    await page.getByRole("link", { name: /admissions crm/i }).click();
    await expect(page).toHaveURL(/\/admin\/crm/, { timeout: 25_000 });

    const leadRow = page.getByRole("row", { name: new RegExp(studentName) });
    await expect(leadRow).toBeVisible();

    // 4. Open lead activity Sheet and wait for POST /logs 201 before reloading
    await leadRow.getByText(studentName).click();

    const activitySheet = page.locator('[data-slot="sheet-content"]');
    await expect(activitySheet).toBeVisible();

    await activitySheet
      .getByPlaceholder(/add follow-up summary/i)
      .fill(followUpRemark);

    const createLogResponse = page.waitForResponse(
      (res) =>
        res.url().includes("/api/admin/enquiries/") &&
        res.url().endsWith("/logs") &&
        res.request().method() === "POST",
    );
    await activitySheet.getByRole("button", { name: "Log Activity" }).click();
    expect((await createLogResponse).status()).toBe(201);

    await expect(activitySheet.getByText(followUpRemark)).toBeVisible();

    // 5. Reload page, re-open the Sheet, and verify persistence
    await page.reload();
    await page
      .getByRole("row", { name: new RegExp(studentName) })
      .getByText(studentName)
      .click();

    const reloadedSheet = page.locator('[data-slot="sheet-content"]');
    await expect(reloadedSheet.getByText(followUpRemark)).toBeVisible();
  });
});
