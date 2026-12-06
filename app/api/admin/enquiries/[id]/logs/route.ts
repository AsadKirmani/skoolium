import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { requireSchoolAuth } from "@/lib/auth";

const createLogSchema = z
  .object({
    action: z
      .enum(["note", "call", "whatsapp", "visit", "follow_up"])
      .default("note"),
    remark: z.string().trim().min(2, "Remark is too short").max(500),
  })
  .strict();

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  try {
    const auth = await requireSchoolAuth([
      "school_admin",
      "counselor",
      "clerk",
    ]);
    if (!auth.session) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id: enquiryId } = await context.params;
    if (!z.string().uuid().safeParse(enquiryId).success) {
      return NextResponse.json(
        { error: "Invalid enquiry ID" },
        { status: 400 },
      );
    }

    const schoolId = auth.session.schoolId!;

    const rawLogs = await db.orm.public.EnquiryLogs.select(
      "id",
      "action",
      "remark",
      "createdAt",
    )
      .include("user", (u) => u.select("name"))
      .where({ enquiryId, schoolId })
      .orderBy((l) => l.createdAt.desc())
      .all();

    const logs = rawLogs.map((l) => ({
      id: l.id,
      action: l.action,
      remark: l.remark,
      createdAt: l.createdAt,
      actorName: l.user?.name ?? "Staff",
    }));

    return NextResponse.json({ logs });
  } catch (err) {
    console.error("GET enquiry logs error:", err);
    return NextResponse.json(
      { error: "Failed to load follow-up logs" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request, context: RouteContext) {
  const auth = await requireSchoolAuth(["school_admin", "counselor", "clerk"]);
  if (!auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: enquiryId } = await context.params;
  if (!z.string().uuid().safeParse(enquiryId).success) {
    return NextResponse.json({ error: "Invalid enquiry ID" }, { status: 400 });
  }

  const parsed = createLogSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid log payload" },
      { status: 400 },
    );
  }

  const schoolId = auth.session.schoolId!;
  const userId = auth.session.userId;

  const enquiry = await db.orm.public.AdmissionEnquiries.select("id")
    .where({ id: enquiryId, schoolId })
    .first();

  if (!enquiry) {
    return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
  }

  const created = await db.orm.public.EnquiryLogs.create({
    schoolId,
    enquiryId,
    userId,
    action: parsed.data.action,
    remark: parsed.data.remark,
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
    { status: 201 },
  );
}
