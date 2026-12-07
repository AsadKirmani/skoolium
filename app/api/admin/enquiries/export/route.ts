import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/guards";
import type { SchoolType } from "@/types/school";

function escapeCsvCell(value: unknown): string {
  const raw = value == null ? "" : String(value);
  // Prevent CSV / Excel formula injection
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function getCategoryColumns(schoolType: SchoolType) {
  if (schoolType === "preschool") {
    return [
      { header: "Child DOB", get: (m: Record<string, unknown>) => m.childDob ?? "" },
      {
        header: "Trial Class",
        get: (m: Record<string, unknown>) => (m.trialClassRequested ? "Yes" : "No"),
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

export async function GET() {
  const auth = await requireAdmin({ roles: ["school_admin"] });
  if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId!;
  const schoolType = (auth.school?.schoolType ?? "k12") as SchoolType;

  const [leads, stages, staff] = await Promise.all([
    db.orm.public.AdmissionEnquiries.where({ schoolId })
      .orderBy((e) => e.createdAt.desc())
      .all(),
    db.orm.public.CrmStages.select("id", "name").where({ schoolId }).all(),
    db.orm.public.Users.select("id", "name").where({ schoolId }).all(),
  ]);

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
      lead.nextFollowUpAt ? lead.nextFollowUpAt.toISOString().slice(0, 10) : "",
      ...extraCols.map((c) => c.get(meta)),
      lead.notes ?? "",
      lead.createdAt.toISOString().slice(0, 10),
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  const csv = [headers.map(escapeCsvCell).join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}