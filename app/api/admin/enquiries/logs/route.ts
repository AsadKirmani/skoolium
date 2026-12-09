import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/guards";
import { createEnquiryLogSchema } from "@/lib/validators";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const enquiryIdQuerySchema = z.string().uuid("Invalid enquiry ID");

export async function GET(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "crm_manager"],
  });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const parsedId = enquiryIdQuerySchema.safeParse(
    searchParams.get("enquiryId"),
  );
  if (!parsedId.success) {
    return NextResponse.json(
      { error: "Invalid enquiry ID" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const schoolId = auth.session.schoolId!;

  const enquiry = await db.orm.public.AdmissionEnquiries.select("id")
    .where({ id: parsedId.data, schoolId })
    .first();

  if (!enquiry) {
    return NextResponse.json(
      { error: "Enquiry not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const logs = await db.orm.public.EnquiryLogs.where({
    schoolId,
    enquiryId: enquiry.id,
  })
    .orderBy((l) => l.createdAt.desc())
    .all();

  return NextResponse.json({ logs }, { headers: NO_STORE_HEADERS });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "crm_manager"],
  });
  if (!auth.ok) return auth.response;

  const parsed = createEnquiryLogSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid log payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const schoolId = auth.session.schoolId!;
  const userId = auth.session.userId;
  const { enquiryId, action, remark, nextFollowUpAt } = parsed.data;

  const enquiry = await db.orm.public.AdmissionEnquiries.select("id")
    .where({ id: enquiryId, schoolId })
    .first();

  if (!enquiry) {
    return NextResponse.json(
      { error: "Enquiry not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const created = await db.transaction(async (tx) => {
    const log = await tx.orm.public.EnquiryLogs.create({
      schoolId,
      enquiryId,
      userId,
      action,
      remark,
      nextFollowUpAt: nextFollowUpAt ?? null,
    });

    if (nextFollowUpAt instanceof Date) {
      await tx.orm.public.AdmissionEnquiries.where({
        id: enquiryId,
        schoolId,
      }).update({
        updatedAt: new Date(),
        ...(nextFollowUpAt instanceof Date ? { nextFollowUpAt } : {}),
      });
    }

    return log;
  });

  return NextResponse.json(
    { log: created },
    { status: 201, headers: NO_STORE_HEADERS },
  );
}
