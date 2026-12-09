import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/guards";
import { MANUAL_LOG_ACTIONS } from "@/lib/validators";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const enquiryIdSchema = z.string().uuid("Invalid enquiry ID");

const createLogSchema = z
  .object({
    action: z.enum(MANUAL_LOG_ACTIONS).default("note"),
    remark: z.string().trim().min(2, "Remark is too short").max(1000),
  })
  .strict();

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  try {
    const auth = await requireAdmin({
      roles: ["school_admin", "crm_manager"],
      //module: "admissionCrm",
    });
    if (!auth.ok) return auth.response;

    const { id: enquiryId } = await context.params;
    if (!enquiryIdSchema.safeParse(enquiryId).success) {
      return NextResponse.json(
        { error: "Invalid enquiry ID" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const schoolId = auth.session.schoolId!;

    const enquiry = await db.orm.public.AdmissionEnquiries.select("id")
      .where({ id: enquiryId, schoolId })
      .first();

    if (!enquiry) {
      return NextResponse.json(
        { error: "Enquiry not found" },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    const rawLogs = await db.orm.public.EnquiryLogs.select(
      "id",
      "action",
      "remark",
      "createdAt",
    )
      .include("user", (u) => u.select("name"))
      .where({ enquiryId: enquiry.id, schoolId })
      .orderBy((l) => l.createdAt.desc())
      .all();

    const logs = rawLogs.map((l) => ({
      id: l.id,
      action: l.action,
      remark: l.remark,
      createdAt: l.createdAt,
      actorName: l.user?.name ?? "Staff",
    }));

    return NextResponse.json({ logs }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    console.error("GET enquiry logs error:", err);
    return NextResponse.json(
      { error: "Failed to load follow-up logs" },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function POST(req: Request, context: RouteContext) {
  try {
    const auth = await requireAdmin({
      roles: ["school_admin", "crm_manager"],
      //module: "admissionCrm",
    });
    if (!auth.ok) return auth.response;

    const { id: enquiryId } = await context.params;
    if (!enquiryIdSchema.safeParse(enquiryId).success) {
      return NextResponse.json(
        { error: "Invalid enquiry ID" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const parsed = createLogSchema.safeParse(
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
        enquiryId: enquiry.id,
        userId,
        action: parsed.data.action,
        remark: parsed.data.remark,
      });

      await tx.orm.public.AdmissionEnquiries.where({
        id: enquiry.id,
        schoolId,
      }).update({ updatedAt: new Date() });

      return log;
    });

    return NextResponse.json(
      {
        log: {
          id: created.id,
          action: created.action,
          remark: created.remark,
          createdAt: created.createdAt,
          actorName: auth.session.name ?? "Staff",
        },
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error("POST enquiry log error:", err);
    return NextResponse.json(
      { error: "Failed to save follow-up log" },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
