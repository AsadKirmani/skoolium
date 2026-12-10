import { execSync } from "node:child_process";

const BASE_URL = process.env.QA_BASE_URL || "http://localhost:3000";
const PASSWORD = process.env.QA_PASSWORD || "DevBootstrap#2026";

const ACCOUNTS = {
  aAdmin: process.env.QA_A_ADMIN || "admin@greenvalley.in",
  aCms: process.env.QA_A_CMS || "cms@greenvalley.in",
  aCrm: process.env.QA_A_CRM || "crm@greenvalley.in",
  bAdmin: process.env.QA_B_ADMIN || "admin@littlebuds.in",
};

const SLUGS = {
  schoolA: process.env.QA_SLUG_A || "greenvalley",
  schoolB: process.env.QA_SLUG_B || "littlebuds",
  unknown: "unknownschool",
};

interface CheckResult {
  id: number;
  name: string;
  passed: boolean;
  detail: string;
}

const results: CheckResult[] = [];
const cleanupTasks: Array<() => Promise<void>> = [];

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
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
    console.log(`✅ [${id}/9] ${name} — ${detail}`);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    results.push({ id, name, passed: false, detail });
    console.error(`❌ [${id}/9] ${name} — ${detail}`);
  }
}

async function login(email: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Login failed for ${email} (${res.status}): ${body}`);
  }

  const rawCookies =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : (res.headers.get("set-cookie")?.split(/,(?=[^;]+=)/) ?? []);

  const cookieHeader = rawCookies
    .map((c) => c.split(";")[0].trim())
    .join("; ");
  assert(cookieHeader.length > 0, `No session cookie returned for ${email}`);
  return cookieHeader;
}

async function api(
  path: string,
  options: {
    method?: string;
    cookie?: string;
    refererSlug?: string;
    body?: unknown;
  } = {},
) {
  const headers: Record<string, string> = {};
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

async function main() {
  console.log(`\nRunning v1.0 QA Smoke Suite against ${BASE_URL}\n`);

  const [aAdmin, aCms, aCrm, bAdmin] = await Promise.all([
    login(ACCOUNTS.aAdmin),
    login(ACCOUNTS.aCms),
    login(ACCOUNTS.aCrm),
    login(ACCOUNTS.bAdmin),
  ]);

  // 1. Cross-tenant isolation
  await runCheck(1, "Cross-tenant isolation", async () => {
    const created = await api("/api/admin/notices", {
      method: "POST",
      cookie: bAdmin,
      body: { title: `QA Tenant B ${Date.now()}`, noticeDate: "2026-12-09" },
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

    return "PATCH=404, DELETE=404";
  });

  // 2. Role matrix enforcement
  await runCheck(2, "Role matrix enforcement", async () => {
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

    return "cms->CRM=403, crm->CMS=403, crm->Export=403";
  });

  // 3. Public tenant path resolution
  await runCheck(3, "Public tenant path resolution", async () => {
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

    return "Unknown slug Page=404, API=404";
  });

  // 4. Optional module disabled-state
  await runCheck(4, "Optional module disabled-state", async () => {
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

  // 5. CMS Draft leak check
  await runCheck(5, "CMS Draft leak check", async () => {
    const marker = `QA_DRAFT_LEAK_${Date.now()}`;
    const created = await api("/api/admin/notices", {
      method: "POST",
      cookie: aAdmin,
      body: { title: marker, noticeDate: "2026-12-09" },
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

  // 6. CMS PATCH partial-update parity
  await runCheck(6, "CMS PATCH partial-update parity", async () => {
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

  // 7. Category metadata + CSV export
  await runCheck(7, "Category metadata + CSV export", async () => {
    const uniqueName = `QA Preschool ${Date.now()}`;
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

    const csv = await api("/api/admin/enquiries/export", { cookie: bAdmin });
    assert(csv.status === 200, `CSV export expected 200, got ${csv.status}`);
    assert(
      (csv.headers.get("content-type") || "").includes("text/csv"),
      "CSV export missing text/csv content-type",
    );
    assert(
      csv.text.includes(uniqueName),
      "Exported CSV missing submitted Preschool lead",
    );
    assert(
      csv.text.includes("2022-05-14"),
      "Exported CSV missing childDob metadata",
    );

    return "Preschool metadata persisted and present in CSV";
  });

  // 8. Public enquiry idempotency, honeypot & rate-limit
  await runCheck(
    8,
    "Public enquiry idempotency, honeypot & rate-limit",
    async () => {
      const payload = {
        studentName: `QA Idem ${Date.now()}`,
        parentName: "QA Parent",
        phone: "9811199988",
        classApplyingFor: "Class 6",
        details: { previousSchool: "DPS" },
      };

      const first = await api("/api/public/enquiries", {
        method: "POST",
        refererSlug: SLUGS.schoolA,
        body: payload,
      });
      assert(
        first.status === 201,
        `1st enquiry expected 201, got ${first.status}`,
      );

      const second = await api("/api/public/enquiries", {
        method: "POST",
        refererSlug: SLUGS.schoolA,
        body: payload,
      });
      assert(
        second.status === 200 && second.json?.duplicate === true,
        `Duplicate enquiry expected 200 duplicate=true, got ${second.status}`,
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

      return "Idempotency=200(dup), Honeypot=201, RateLimit=429+Retry-After";
    },
  );

  // 9. Typecheck & production build
  await runCheck(9, "Typecheck & production build", async () => {
    if (process.env.SKIP_BUILD === "1") {
      return "Skipped (SKIP_BUILD=1)";
    }
    execSync("npx tsc --noEmit && npm run build", { stdio: "pipe" });
    return "tsc --noEmit & next build passed";
  });

  for (const task of cleanupTasks) {
    await task().catch(() => {});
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