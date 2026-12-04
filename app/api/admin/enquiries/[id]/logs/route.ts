import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { admissionEnquiries, enquiryLogs, users } from "@/db/schema";
import { requireSchoolAuth } from "@/lib/auth";

const createLogSchema = z
  .object({
    action: z.enum(["note", "call", "whatsapp", "visit", "follow_up"]).default("note"),
    remark: z.string().trim().min(2, "Remark is too short").max(500),
  })
  .strict();

interface RouteContext {
  params: Promise<{ id: string }>;
}

// export async function GET(_req: Request, context: RouteContext) {
//   const auth = await requireSchoolAuth(["school_admin", "counselor", "clerk"]);
//   if (!auth.session) {
//     return NextResponse.json({ error: auth.error }, { status: auth.status });
//   }

//   const { id: enquiryId } = await context.params;
//   if (!z.string().uuid().safeParse(enquiryId).success) {
//     return NextResponse.json({ error: "Invalid enquiry ID" }, { status: 400 });
//   }

//   const schoolId = auth.session.schoolId!;

//   const logs = await db
//     .select({
//       id: enquiryLogs.id,
//       action: enquiryLogs.action,
//       remark: enquiryLogs.remark,
//       createdAt: enquiryLogs.createdAt,
//       actorName: users.name,
//     })
//     .from(enquiryLogs)
//     .leftJoin(users, eq(enquiryLogs.userId, users.id))
//     .where(
//       and(
//         eq(enquiryLogs.enquiryId, enquiryId),
//         eq(enquiryLogs.schoolId, schoolId),
//       ),
//     )
//     .orderBy(desc(enquiryLogs.createdAt));

//   return NextResponse.json({ logs });
// }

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

  const [enquiry] = await db
    .select({ id: admissionEnquiries.id })
    .from(admissionEnquiries)
    .where(
      and(
        eq(admissionEnquiries.id, enquiryId),
        eq(admissionEnquiries.schoolId, schoolId),
      ),
    )
    .limit(1);

  if (!enquiry) {
    return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
  }

  const [created] = await db
    .insert(enquiryLogs)
    .values({
      schoolId,
      enquiryId,
      userId,
      action: parsed.data.action,
      remark: parsed.data.remark,
    })
    .returning();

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