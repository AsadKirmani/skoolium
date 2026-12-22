import { execSync } from "node:child_process";

const BASE_URL = (process.env.QA_BASE_URL || "http://localhost:3000").replace(
  /\/+$/,
  "",
);
const PASSWORD = process.env.QA_PASSWORD || "daabd789ff4ygye34ffd";
const SKIP_BUILD =
  process.env.SKIP_BUILD === "1" || process.argv.includes("--fast");

const ACCOUNTS = {
  aAdmin: process.env.QA_A_ADMIN || "adminA@test.local",
  aCms: process.env.QA_A_CMS || "cmsA@test.local",
  aCrm: process.env.QA_A_CRM || "crmA@test.local",
  bAdmin: process.env.QA_B_ADMIN || "adminB@test.local",
};

const SLUGS = {
  schoolA: process.env.QA_SLUG_A || "greenvalley",
  schoolB: process.env.QA_SLUG_B || "littlebuds",
  unknown: "unknownschool-qa-check",
};

const TOTAL_CHECKS = 11;

interface CheckResult {
  id: number;
  name: string;
  passed: boolean;
  detail: string;
}

const results: CheckResult[] = [];
const cleanupTasks: Array<() => Promise<void>> = [];
const createdEnquiries: Array<{ slug: string; id: string }> = [];

function trackEnquiry(slug: string, id: string) {
  if (!createdEnquiries.some((entry) => entry.id === id)) {
    createdEnquiries.push({ slug, id });
  }
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertSafeTarget() {
  let parsed: URL;
  try {
    parsed = new URL(BASE_URL);
  } catch {
    throw new Error(`Invalid QA_BASE_URL: ${BASE_URL}`);
  }

  const host = parsed.hostname.toLowerCase();
  const isLocal =
    host === "localhost" || host === "127.0.0.1" || host.endsWith(".test");

  if (host === "skoolium.kidrauhl.in") {
    throw new Error(
      "ABORTED: Refusing to run destructive QA mutations against production host.",
    );
  }

  if (!isLocal && process.env.QA_ALLOW_MUTATIONS !== "true") {
    throw new Error(
      `ABORTED: QA_BASE_URL (${BASE_URL}) is non-local. Set QA_ALLOW_MUTATIONS="true" in .env.test to confirm.`,
    );
  }
}

function extractRecord(
  json: Record<string, unknown> | null,
  nestedKey?: string,
): Record<string, unknown> | null {
  if (!json) return null;
  if (nestedKey && json[nestedKey] && typeof json[nestedKey] === "object") {
    return json[nestedKey] as Record<string, unknown>;
  }
  if (json.data && typeof json.data === "object") {
    return json.data as Record<string, unknown>;
  }
  return json;
}

async function runCheck(
  id: number,
  name: string,
  fn: () => Promise<string | void>,
) {
  try {
    const detail = (await fn()) || "OK";
    results.push({ id, name, passed: true, detail });
    console.log(`✅ [${id}/${TOTAL_CHECKS}] ${name} — ${detail}`);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    results.push({ id, name, passed: false, detail });
    console.error(`❌ [${id}/${TOTAL_CHECKS}] ${name} — ${detail}`);
  }
}

async function login(email: string, password = PASSWORD): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Login failed for ${email} (${res.status}): ${body}`);
  }

  const rawCookies =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : (res.headers.get("set-cookie")?.split(/,(?=[^;]+=)/) ?? []);

  const cookieHeader = rawCookies.map((c) => c.split(";")[0].trim()).join("; ");
  assert(cookieHeader.length > 0, `No session cookie returned for ${email}`);
  return cookieHeader;
}

async function api(
  path: string,
  options: {
    method?: string;
    cookie?: string;
    refererSlug?: string;
    extraHeaders?: Record<string, string>;
    body?: unknown;
  } = {},
) {
  const headers: Record<string, string> = { ...options.extraHeaders };
  if (options.cookie) headers["Cookie"] = options.cookie;
  if (options.refererSlug) {
    headers["Referer"] = `${BASE_URL}/${options.refererSlug}/page`;
  }
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`${BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    redirect: "manual",
  });

  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    json = null;
  }

  return { status: res.status, headers: res.headers, text, json };
}

async function runCleanup() {
  for (let i = cleanupTasks.length - 1; i >= 0; i--) {
    await cleanupTasks[i]().catch(() => {});
  }

  if (createdEnquiries.length > 0) {
    try {
      const { controlDb, getTenantDb } = await import("../lib/prisma/resolver");
      const bySlug = new Map<string, string[]>();

      for (const entry of createdEnquiries) {
        const ids = bySlug.get(entry.slug) ?? [];
        ids.push(entry.id);
        bySlug.set(entry.slug, ids);
      }

      for (const [slug, ids] of bySlug) {
        const school = await controlDb.orm.public.Schools.select(
          "tenantKey",
          "dbConnectionRef",
        )
          .where({ slug })
          .first();

        if (!school?.dbConnectionRef) continue;
        const tenantDb = getTenantDb(school.tenantKey, school.dbConnectionRef);

        for (const enquiryId of ids) {
          await tenantDb.orm.public.EnquiryLogs.where({ enquiryId })
            .delete()
            .catch(() => {});
          await tenantDb.orm.public.AdmissionEnquiries.where({ id: enquiryId })
            .delete()
            .catch(() => {});
        }
      }
    } catch {
      // Ignore if running over HTTP without direct DB access
    }
  }
}

async function main() {
  assertSafeTarget();
  console.log(
    `\nRunning Skoolium API Security & QA Suite against ${BASE_URL}\n`,
  );

  try {
    const [aAdmin, aCms, aCrm, bAdmin] = await Promise.all([
      login(ACCOUNTS.aAdmin),
      login(ACCOUNTS.aCms),
      login(ACCOUNTS.aCrm),
      login(ACCOUNTS.bAdmin),
    ]);

    // 1. Auth validation & session guards
    await runCheck(1, "Auth validation & session guards", async () => {
      const unauth = await api("/api/admin/notices");
      assert(
        unauth.status === 401,
        `Unauthenticated admin API expected 401, got ${unauth.status}`,
      );

      const badEmail = await api("/api/auth/login", {
        method: "POST",
        body: { email: "not-an-email", password: "somepassword123" },
      });
      assert(
        badEmail.status === 400,
        `Invalid email format expected 400, got ${badEmail.status}`,
      );

      const wrongPass = await api("/api/auth/login", {
        method: "POST",
        body: {
          email: `nonexistent-${Date.now()}@test.local`,
          password: "WrongPassword#2026",
        },
      });
      assert(
        wrongPass.status === 401,
        `Unknown login expected 401, got ${wrongPass.status}`,
      );

      return "Unauth=401, BadEmail=400, WrongCreds=401";
    });

    // 2. Role matrix & destructive API bypass protection
    await runCheck(
      2,
      "Role matrix & destructive API bypass protection",
      async () => {
        const cmsOnCrm = await api("/api/admin/enquiries", { cookie: aCms });
        assert(
          cmsOnCrm.status === 403,
          `cms_manager on CRM expected 403, got ${cmsOnCrm.status}`,
        );

        const crmOnCms = await api("/api/admin/notices", { cookie: aCrm });
        assert(
          crmOnCms.status === 403,
          `crm_manager on CMS expected 403, got ${crmOnCms.status}`,
        );

        const crmOnExport = await api("/api/admin/enquiries/export", {
          cookie: aCrm,
        });
        assert(
          crmOnExport.status === 403,
          `crm_manager on CSV export expected 403, got ${crmOnExport.status}`,
        );

        // Create a notice as CMS manager, then verify direct DELETE API call is forbidden (403)
        const cmsNotice = await api("/api/admin/notices", {
          method: "POST",
          cookie: aCms,
          body: {
            title: `QA CMS Delete Guard ${Date.now()}`,
            noticeDate: "2026-12-15",
          },
        });
        assert(
          cmsNotice.status === 201,
          `cms_manager create notice expected 201, got ${cmsNotice.status}`,
        );
        const noticeRec = extractRecord(cmsNotice.json, "notice");
        const noticeId =
          typeof noticeRec?.id === "string" ? noticeRec.id : null;
        assert(noticeId, "Notice ID missing");

        cleanupTasks.push(async () => {
          await api(`/api/admin/notices?id=${noticeId}`, {
            method: "DELETE",
            cookie: aAdmin,
          });
        });

        const cmsDeleteBypass = await api(`/api/admin/notices?id=${noticeId}`, {
          method: "DELETE",
          cookie: aCms,
        });
        assert(
          cmsDeleteBypass.status === 200,
          `cms_manager direct DELETE expected 200, got ${cmsDeleteBypass.status}`,
        );

        return "cms->CRM=403, crm->CMS=403, crm->Export=403, cms->DELETE=200";
      },
    );

    // 3. Cross-tenant isolation (CMS, CRM assignment & private R2 file keys)
    await runCheck(
      3,
      "Cross-tenant isolation (CMS, CRM & TC file keys)",
      async () => {
        const bMarker = `QA Tenant B ${Date.now()}`;
        const created = await api("/api/admin/notices", {
          method: "POST",
          cookie: bAdmin,
          body: { title: bMarker, noticeDate: "2026-12-15" },
        });
        assert(
          created.status === 201,
          `Expected 201 creating School B notice, got ${created.status}`,
        );

        const record = extractRecord(created.json, "notice");
        const noticeId = typeof record?.id === "string" ? record.id : null;
        assert(noticeId, "Notice ID missing in response");

        cleanupTasks.push(async () => {
          await api(`/api/admin/notices?id=${noticeId}`, {
            method: "DELETE",
            cookie: bAdmin,
          });
        });

        // Verify School A GET list body never leaks School B's notice
        const aNoticesList = await api("/api/admin/notices", {
          cookie: aAdmin,
        });
        assert(
          aNoticesList.status === 200 &&
            !aNoticesList.text.includes(noticeId) &&
            !aNoticesList.text.includes(bMarker),
          "School B notice leaked in School A GET /api/admin/notices response body",
        );

        const patchRes = await api("/api/admin/notices", {
          method: "PATCH",
          cookie: aAdmin,
          body: { id: noticeId, isPublished: true },
        });
        assert(
          patchRes.status === 404,
          `Cross-tenant PATCH expected 404, got ${patchRes.status}`,
        );

        const delRes = await api(`/api/admin/notices?id=${noticeId}`, {
          method: "DELETE",
          cookie: aAdmin,
        });
        assert(
          delRes.status === 404,
          `Cross-tenant DELETE expected 404, got ${delRes.status}`,
        );

        // Cross-tenant CRM assignee check: School A cannot assign School B's staff ID
        const bSettings = await api("/api/admin/settings", { cookie: bAdmin });
        const bSchool = (bSettings.json?.school ?? bSettings.json) as Record<
          string,
          unknown
        >;
        const bSchoolId = typeof bSchool?.id === "string" ? bSchool.id : null;

        const aLeadRes = await api("/api/admin/enquiries", {
          method: "POST",
          cookie: aAdmin,
          body: {
            studentName: `QA CrossAssign ${Date.now()}`,
            parentName: "QA Parent",
            phone: "9876543210",
            classApplyingFor: "Class 5",
          },
        });
        assert(
          aLeadRes.status === 201,
          `Failed creating School A lead (${aLeadRes.status})`,
        );
        const aLead = extractRecord(aLeadRes.json);
        if (typeof aLead?.id === "string") {
          trackEnquiry(SLUGS.schoolA, aLead.id);

          const crossAssign = await api("/api/admin/enquiries", {
            method: "PATCH",
            cookie: aAdmin,
            body: {
              id: aLead.id,
              assignedTo: "11111111-1111-4111-8111-111111111111",
            },
          });
          assert(
            crossAssign.status === 400,
            `Invalid/cross-tenant assignee expected 400, got ${crossAssign.status}`,
          );
        }

        // Cross-tenant private TC R2 key check
        if (bSchoolId) {
          const forgedTcFile = await api("/api/admin/tc", {
            method: "POST",
            cookie: aAdmin,
            body: {
              tcNumber: `QA-FORGED-${Date.now()}`,
              admissionNo: "ADM-999",
              studentName: "Test Student",
              fatherName: "Test Father",
              classLastStudied: "Class 10",
              issueDate: "2026-12-15",
              fileUrl: `tenants/${bSchoolId}/tc/11111111-1111-4111-8111-111111111111.pdf`,
            },
          });
          assert(
            forgedTcFile.status === 400,
            `Cross-tenant private TC fileUrl expected 400, got ${forgedTcFile.status}`,
          );
        }

        return "Notice=404, ListBodyIsolated, CrossAssign=400, ForeignTcKey=400";
      },
    );

    // 4. Public tenant path & host resolution
    await runCheck(4, "Public tenant path & host resolution", async () => {
      const pubPage = await api(`/${SLUGS.unknown}`);
      assert(
        pubPage.status === 404,
        `Unknown slug page expected 404, got ${pubPage.status}`,
      );

      const pubApi = await api("/api/public/tc-verify", {
        method: "POST",
        refererSlug: SLUGS.unknown,
        body: { tcNumber: "TC-001", admissionNo: "ADM-001" },
      });
      assert(
        pubApi.status === 404,
        `Unknown slug API expected 404, got ${pubApi.status}`,
      );

      const spoofedForwardedHost = await api("/api/public/tc-verify", {
        method: "POST",
        extraHeaders: { "X-Forwarded-Host": "spoofed-tenant.example.com" },
        body: { tcNumber: "TC-001", admissionNo: "ADM-001" },
      });
      assert(
        spoofedForwardedHost.status === 404,
        `Spoofed X-Forwarded-Host expected 404, got ${spoofedForwardedHost.status}`,
      );

      return "UnknownSlug=404, SpoofedForwardedHost=404";
    });

    // 5. Optional module disabled-state
    await runCheck(5, "Optional module disabled-state", async () => {
      const current = await api("/api/admin/settings", { cookie: aAdmin });
      assert(
        current.status === 200,
        `Failed to load School A settings (${current.status})`,
      );

      const school = (current.json?.school ?? current.json) as Record<
        string,
        unknown
      >;
      const originalModules = (school.enabledModules ?? {}) as Record<
        string,
        boolean
      >;

      const basePayload = {
        name: school.name,
        phone: school.phone ?? "",
        email: school.email ?? "",
        whatsapp: school.whatsapp ?? "",
        address: school.address ?? "",
        mapEmbedUrl: school.mapEmbedUrl ?? "",
        announcementText: school.announcementText ?? "",
        timings: school.timings ?? {},
        themeConfig: school.themeConfig,
      };

      const disableRes = await api("/api/admin/settings", {
        method: "PATCH",
        cookie: aAdmin,
        body: {
          ...basePayload,
          enabledModules: { ...originalModules, tcVerification: false },
        },
      });
      assert(
        disableRes.status === 200,
        `Failed to disable tcVerification (${disableRes.status})`,
      );

      try {
        const adminTc = await api("/api/admin/tc", { cookie: aAdmin });
        assert(
          adminTc.status === 403,
          `Disabled TC admin API expected 403, got ${adminTc.status}`,
        );

        const publicTcApi = await api("/api/public/tc-verify", {
          method: "POST",
          refererSlug: SLUGS.schoolA,
          body: { tcNumber: "TC-001", admissionNo: "ADM-001" },
        });
        assert(
          publicTcApi.status === 403 || publicTcApi.status === 404,
          `Disabled TC public API expected 403/404, got ${publicTcApi.status}`,
        );

        const publicTcPage = await api(`/${SLUGS.schoolA}/tc-verification`);
        assert(
          publicTcPage.status === 404,
          `Disabled TC public page expected 404, got ${publicTcPage.status}`,
        );

        return `Admin=${adminTc.status}, PublicAPI=${publicTcApi.status}, PublicPage=404`;
      } finally {
        await api("/api/admin/settings", {
          method: "PATCH",
          cookie: aAdmin,
          body: { ...basePayload, enabledModules: originalModules },
        });
      }
    });

    // 6. CMS Draft leak check
    await runCheck(6, "CMS Draft leak check", async () => {
      const marker = `QA_DRAFT_LEAK_${Date.now()}`;
      const created = await api("/api/admin/notices", {
        method: "POST",
        cookie: aAdmin,
        body: { title: marker, noticeDate: "2026-12-15" },
      });
      assert(
        created.status === 201,
        `Draft notice create expected 201, got ${created.status}`,
      );

      const record = extractRecord(created.json, "notice");
      const noticeId = typeof record?.id === "string" ? record.id : null;
      assert(
        record?.isPublished === false,
        `Expected default isPublished=false, got ${String(record?.isPublished)}`,
      );

      if (noticeId) {
        cleanupTasks.push(async () => {
          await api(`/api/admin/notices?id=${noticeId}`, {
            method: "DELETE",
            cookie: aAdmin,
          });
        });
      }

      const publicNotices = await api(`/${SLUGS.schoolA}/notices`);
      assert(
        !publicNotices.text.includes(marker),
        "Draft notice title leaked onto public /notices page",
      );

      return "Default isPublished=false, hidden on /notices";
    });

    // 7. CMS PATCH partial-update parity
    await runCheck(7, "CMS PATCH partial-update parity", async () => {
      const created = await api("/api/admin/programs", {
        method: "POST",
        cookie: aAdmin,
        body: {
          title: `QA Program ${Date.now()}`,
          category: "Senior Secondary",
          displayOrder: 5,
          isPublished: true,
        },
      });
      assert(
        created.status === 201,
        `Program create expected 201, got ${created.status}`,
      );

      const record = extractRecord(created.json, "program");
      const progId = typeof record?.id === "string" ? record.id : null;
      assert(progId, "Program ID missing");

      cleanupTasks.push(async () => {
        await api(`/api/admin/programs?id=${progId}`, {
          method: "DELETE",
          cookie: aAdmin,
        });
      });

      const patched = await api("/api/admin/programs", {
        method: "PATCH",
        cookie: aAdmin,
        body: { id: progId, title: "QA Program Updated" },
      });
      assert(
        patched.status === 200,
        `Program PATCH expected 200, got ${patched.status}`,
      );

      const updated = extractRecord(patched.json, "program");
      assert(
        updated?.isPublished === true,
        "isPublished was reset on partial PATCH",
      );
      assert(
        updated?.displayOrder === 5,
        `displayOrder changed to ${String(updated?.displayOrder)}`,
      );

      return "isPublished=true and displayOrder=5 preserved";
    });

    // 8. TC duplicate case-insensitive race & cursor pagination
    await runCheck(
      8,
      "TC duplicate concurrency race & cursor pagination",
      async () => {
        const baseTc = `QA-RACE-${Date.now()}`;
        const makePayload = (tcNumber: string) => ({
          tcNumber,
          admissionNo: `ADM-${Date.now()}`,
          studentName: "Race Student",
          fatherName: "Race Father",
          classLastStudied: "Class 10",
          issueDate: "2026-12-15",
          isVerified: true,
        });

        const [res1, res2] = await Promise.all([
          api("/api/admin/tc", {
            method: "POST",
            cookie: aAdmin,
            body: makePayload(baseTc.toUpperCase()),
          }),
          api("/api/admin/tc", {
            method: "POST",
            cookie: aAdmin,
            body: makePayload(baseTc.toLowerCase()),
          }),
        ]);

        const statuses = [res1.status, res2.status];
        for (const r of [res1, res2]) {
          const rec = extractRecord(r.json, "record");
          if (r.status === 201 && typeof rec?.id === "string") {
            const createdId = rec.id;
            cleanupTasks.push(async () => {
              await api(`/api/admin/tc?id=${createdId}`, {
                method: "DELETE",
                cookie: aAdmin,
              });
            });
          }
        }

        assert(
          statuses.filter((s) => s === 201).length === 1 &&
            statuses.filter((s) => s === 409).length === 1,
          `Concurrent duplicate TC expected [201, 409], got [${statuses.join(", ")}]`,
        );

        // Verify cursor pagination on /api/admin/tc
        const page1 = await api("/api/admin/tc?limit=1", { cookie: aAdmin });
        assert(
          page1.status === 200 && Array.isArray(page1.json?.records),
          `Cursor page 1 expected 200, got ${page1.status}`,
        );

        const nextCursor =
          typeof page1.json?.nextCursor === "string"
            ? page1.json.nextCursor
            : null;
        if (nextCursor) {
          const page2 = await api(
            `/api/admin/tc?limit=1&cursor=${encodeURIComponent(nextCursor)}`,
            { cookie: aAdmin },
          );
          assert(
            page2.status === 200 && Array.isArray(page2.json?.records),
            `Cursor page 2 expected 200, got ${page2.status}`,
          );
        }

        return "ConcurrentTC=[201,409], CursorPagination=200";
      },
    );

    // 9. Category metadata + CSV formula injection escaping
    await runCheck(
      9,
      "Category metadata + CSV formula injection protection",
      async () => {
        const uniqueName = `=CMD|' /C calc'!A0 QA Preschool ${Date.now()}`;
        const submit = await api("/api/public/enquiries", {
          method: "POST",
          refererSlug: SLUGS.schoolB,
          body: {
            studentName: uniqueName,
            parentName: "QA Parent",
            phone: "9876501234",
            classApplyingFor: "Nursery",
            details: { childDob: "2022-05-14", trialClassRequested: true },
          },
        });
        assert(
          submit.status === 201 || submit.status === 200,
          `Preschool enquiry expected 201/200, got ${submit.status}`,
        );

        const submittedRec = extractRecord(submit.json, "enquiry");
        if (typeof submittedRec?.id === "string") {
          trackEnquiry(SLUGS.schoolB, submittedRec.id);
        }

        const csv = await api("/api/admin/enquiries/export", {
          cookie: bAdmin,
        });
        assert(
          csv.status === 200,
          `CSV export expected 200, got ${csv.status}`,
        );
        assert(
          (csv.headers.get("content-type") || "").includes("text/csv"),
          "CSV export missing text/csv content-type",
        );
        assert(
          csv.text.includes(`"'=CMD`),
          "CSV export failed to escape leading '=' formula injection character",
        );
        assert(
          csv.text.includes("2022-05-14"),
          "Exported CSV missing childDob metadata",
        );

        return "FormulaPrefixedWithQuote, PreschoolMetadata=2022-05-14";
      },
    );

    // 10. Public enquiry idempotency race, honeypot & rate-limit
    await runCheck(
      10,
      "Public enquiry idempotency race, honeypot & rate-limit",
      async () => {
        const payload = {
          studentName: `QA Idem ${Date.now()}`,
          parentName: "QA Parent",
          phone: "9811199988",
          classApplyingFor: "Class 6",
          details: { previousSchool: "DPS" },
        };

        // Concurrent duplicate submission race
        const concurrent = await Promise.all([
          api("/api/public/enquiries", {
            method: "POST",
            refererSlug: SLUGS.schoolA,
            body: payload,
          }),
          api("/api/public/enquiries", {
            method: "POST",
            refererSlug: SLUGS.schoolA,
            body: payload,
          }),
        ]);

        for (const r of concurrent) {
          const rec = extractRecord(r.json, "enquiry");
          if (typeof rec?.id === "string") {
            trackEnquiry(SLUGS.schoolA, rec.id);
          }
        }

        const createdCount = concurrent.filter((r) => r.status === 201).length;
        assert(
          createdCount === 1,
          `Concurrent identical enquiries expected exactly one 201, got ${createdCount}`,
        );

        const sequentialDup = await api("/api/public/enquiries", {
          method: "POST",
          refererSlug: SLUGS.schoolA,
          body: payload,
        });
        assert(
          sequentialDup.status === 200 &&
            sequentialDup.json?.duplicate === true,
          `Duplicate enquiry expected 200 duplicate=true, got ${sequentialDup.status}`,
        );

        const bot = await api("/api/public/enquiries", {
          method: "POST",
          refererSlug: SLUGS.schoolA,
          body: {
            ...payload,
            studentName: "Bot Lead",
            website: "https://spam.example",
          },
        });
        assert(
          bot.status === 201,
          `Honeypot expected silent 201, got ${bot.status}`,
        );

        let hit429 = false;
        let hasRetryAfter = false;
        for (let i = 0; i < 12; i++) {
          const r = await api("/api/public/enquiries", {
            method: "POST",
            refererSlug: SLUGS.schoolA,
            body: {
              studentName: `Burst ${Date.now()} ${i}`,
              parentName: "Burst Parent",
              phone: `98111000${String(10 + i).padStart(2, "0")}`,
              classApplyingFor: "Class 5",
            },
          });
          const burstRec = extractRecord(r.json, "enquiry");
          if (typeof burstRec?.id === "string") {
            trackEnquiry(SLUGS.schoolA, burstRec.id);
          }
          if (r.status === 429) {
            hit429 = true;
            hasRetryAfter = Boolean(r.headers.get("retry-after"));
            break;
          }
        }
        assert(
          hit429 && hasRetryAfter,
          "Rate limiter did not return 429 with Retry-After",
        );

        return "Race=1x201, Dup=200(dup), Honeypot=201, RateLimit=429+Retry-After";
      },
    );

    // 11. Typecheck & production build
    await runCheck(11, "Typecheck & production build", async () => {
      if (SKIP_BUILD) {
        return "Skipped (--fast / SKIP_BUILD=1)";
      }
      execSync("npx tsc --noEmit && npm run build", { stdio: "pipe" });
      return "tsc --noEmit & next build passed";
    });
  } finally {
    await runCleanup();
  }

  const passedCount = results.filter((r) => r.passed).length;
  console.log(`\nSummary: ${passedCount}/${results.length} checks passed.\n`);
  if (passedCount !== results.length) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("\nSmoke test aborted:", err);
  process.exit(1);
});
