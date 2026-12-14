import { NextResponse } from "next/server";
import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/guards";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import type { SchoolType } from "@/types/school";

const MAX_EXPORT_ROWS = 5_000;
const DATE_PARAM_RE = /^\d{4}-\d{2}-\d{2}$/;

function escapeCsvCell(value: unknown): string {
  const raw = value == null ? "" : String(value);
  const trimmedStart = raw.replace(/^[ \t\r\n]+/, "");
  const safe = /^[=+\-@\t\r]/.test(trimmedStart) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatIsoDate(value: unknown): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function parseBoundaryDate(
  raw: string | null,
  endOfDay: boolean,
): Date | null | "invalid" {
  if (!raw || raw.trim() === "") return null;
  const trimmed = raw.trim();
  if (!DATE_PARAM_RE.test(trimmed)) return "invalid";

  const iso = endOfDay
    ? `${trimmed}T23:59:59.999Z`
    : `${trimmed}T00:00:00.000Z`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? "invalid" : parsed;
}

function getCategoryColumns(schoolType: SchoolType) {
  if (schoolType === "preschool") {
    return [
      {
        header: "Child DOB",
        get: (m: Record<string, unknown>) => m.childDob ?? "",
      },
      {
        header: "Trial Class",
        get: (m: Record<string, unknown>) =>
          m.trialClassRequested ? "Yes" : "No",
      },
    ];
  }
  if (schoolType === "k12") {
    return [
      {
        header: "Previous School",
        get: (m: Record<string, unknown>) => m.previousSchool ?? "",
      },
    ];
  }
  if (schoolType === "college") {
    return [
      {
        header: "Last Qualification",
        get: (m: Record<string, unknown>) => m.lastQualification ?? "",
      },
      {
        header: "Entrance Score",
        get: (m: Record<string, unknown>) => m.entranceScore ?? "",
      },
    ];
  }
  return [];
}

export async function GET(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin"],
    module: "admissionCrm",
  });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId!;
  const rate = await checkDistributedRateLimit(
    `crm-export:${schoolId}:${auth.session.userId}`,
    15,
    15 * 60 * 1000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many export requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSec),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const { searchParams } = new URL(req.url);
  const fromDate = parseBoundaryDate(searchParams.get("from"), false);
  const toDate = parseBoundaryDate(searchParams.get("to"), true);

  if (fromDate === "invalid" || toDate === "invalid") {
    return NextResponse.json(
      { error: "Invalid date filter. Use YYYY-MM-DD format." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (fromDate && toDate && fromDate > toDate) {
    return NextResponse.json(
      { error: "'from' date cannot be after 'to' date." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const schoolType = (auth.school?.schoolType ?? "k12") as SchoolType;

  const [leads, stages, staff] = await Promise.all([
    db.orm.public.AdmissionEnquiries.select(
      "studentName",
      "parentName",
      "phone",
      "classApplyingFor",
      "source",
      "stageId",
      "assignedTo",
      "nextFollowUpAt",
      "metadata",
      "notes",
      "createdAt",
    )
      .where((e) => {
        const conditions = [e.schoolId.eq(schoolId)];
        if (fromDate) conditions.push(e.createdAt.gte(fromDate));
        if (toDate) conditions.push(e.createdAt.lte(toDate));
        return and(...conditions);
      })
      .orderBy([(e) => e.createdAt.desc(), (e) => e.id.desc()])
      .limit(MAX_EXPORT_ROWS + 1)
      .all(),
    db.orm.public.CrmStages.select("id", "name").where({ schoolId }).all(),
    db.orm.public.Users.select("id", "name").where({ schoolId }).all(),
  ]);

  if (leads.length > MAX_EXPORT_ROWS) {
    return NextResponse.json(
      {
        error: `Export exceeds the ${MAX_EXPORT_ROWS.toLocaleString()} row limit. Narrow the date range using ?from=YYYY-MM-DD&to=YYYY-MM-DD.`,
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const stageMap = new Map(stages.map((s) => [s.id, s.name]));
  const staffMap = new Map(staff.map((u) => [u.id, u.name]));
  const extraCols = getCategoryColumns(schoolType);

  const headers = [
    "Student Name",
    "Parent Name",
    "Phone",
    "Class / Program",
    "Source",
    "Stage",
    "Assigned To",
    "Next Follow-up",
    ...extraCols.map((c) => c.header),
    "Notes",
    "Created At",
  ];

  const rows = leads.map((lead) => {
    const meta =
      lead.metadata && typeof lead.metadata === "object"
        ? (lead.metadata as Record<string, unknown>)
        : {};

    return [
      lead.studentName,
      lead.parentName,
      lead.phone,
      lead.classApplyingFor,
      lead.source,
      lead.stageId ? (stageMap.get(lead.stageId) ?? "") : "",
      lead.assignedTo ? (staffMap.get(lead.assignedTo) ?? "") : "Unassigned",
      formatIsoDate(lead.nextFollowUpAt),
      ...extraCols.map((c) => c.get(meta)),
      lead.notes ?? "",
      formatIsoDate(lead.createdAt),
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  const csv =
    "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
  const dateTag = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="enquiries-${dateTag}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}