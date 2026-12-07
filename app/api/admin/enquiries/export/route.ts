import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireSchoolAuth } from "@/lib/auth";
import { requireAdmin } from "@/lib/guards";

function csvCell(val: string | null | undefined): string {
  const s = (val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET() {
  const auth = await requireAdmin({
      roles: ["school_admin", "crm_manager"],
    });
    if (!auth.ok) return auth.response;

  const schoolId = auth.session.schoolId!;

  const [leads, stages, staff] = await Promise.all([
    db.orm.public.AdmissionEnquiries
      .where({ schoolId })
      .orderBy((e) => e.createdAt.desc())
      .all(),
    db.orm.public.CrmStages.select("id", "name").where({ schoolId }).all(),
    db.orm.public.Users.select("id", "name").where({ schoolId }).all(),
  ]);

  const stageMap = new Map(stages.map((s) => [s.id, s.name]));
  const staffMap = new Map(staff.map((u) => [u.id, u.name]));

  const headers = [
    "Student Name",
    "Parent Name",
    "Phone",
    "Class / Course",
    "Source",
    "Stage",
    "Assigned To",
    "Next Follow-up",
    "Notes",
    "Created At",
  ];

  const rows = leads.map((l) =>
    [
      csvCell(l.studentName),
      csvCell(l.parentName),
      csvCell(l.phone),
      csvCell(l.classApplyingFor),
      csvCell(l.source),
      csvCell(l.stageId ? stageMap.get(l.stageId) : ""),
      csvCell(l.assignedTo ? staffMap.get(l.assignedTo) : "Unassigned"),
      csvCell(
        l.nextFollowUpAt
          ? new Date(l.nextFollowUpAt).toISOString().slice(0, 10)
          : "",
      ),
      csvCell(l.notes),
      csvCell(new Date(l.createdAt).toISOString().slice(0, 10)),
    ].join(","),
  );

  const csv = [headers.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}