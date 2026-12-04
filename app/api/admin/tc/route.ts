import { NextResponse } from "next/server";
import { eq, and, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { tcRecords } from "@/db/schema";
import { getSession } from "@/lib/auth";

const safeUrlOrPathSchema = z
  .string()
  .trim()
  .max(500, "URL is too long")
  .refine(
    (val) => {
      if (val.startsWith("/")) return !val.startsWith("//");
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http(s) URL or relative /path" }
  );

const createTcSchema = z
  .object({
    tcNumber: z.string().trim().min(1, "TC number is required").max(80),
    admissionNo: z.string().trim().min(1, "Admission number is required").max(80),
    studentName: z.string().trim().min(2, "Student name is required").max(120),
    fatherName: z.string().trim().min(2, "Father's name is required").max(120),
    classLastStudied: z.string().trim().min(1, "Class last studied is required").max(50),
    issueDate: z.string().trim().min(2, "Issue date is required").max(40),
    fileUrl: safeUrlOrPathSchema
      .optional()
      .or(z.literal(""))
      .nullable()
      .transform((v) => (v ? v : null)),
    isVerified: z.boolean().default(true),
  })
  .strict();

const toggleTcVerifiedSchema = z
  .object({
    id: z.string().uuid("Invalid record ID"),
    isVerified: z.boolean(),
  })
  .strict();

const deleteTcSchema = z
  .object({
    id: z.string().uuid("Invalid record ID"),
  })
  .strict();

function getSchoolScope(
  session: Awaited<ReturnType<typeof getSession>>,
  allowedRoles: Array<"school_admin" | "clerk">
) {
  if (!session || !session.schoolId) return null;
  if (!allowedRoles.includes(session.role as "school_admin" | "clerk")) {
    return null;
  }
  return session.schoolId;
}

export async function GET() {
  const session = await getSession();
  const schoolId = getSchoolScope(session, ["school_admin", "clerk"]);
  if (!schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const records = await db
    .select()
    .from(tcRecords)
    .where(eq(tcRecords.schoolId, schoolId))
    .orderBy(desc(tcRecords.createdAt));

  return NextResponse.json({ records });
}

export async function POST(req: Request) {
  const session = await getSession();
  const schoolId = getSchoolScope(session, ["school_admin", "clerk"]);
  if (!schoolId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = createTcSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid TC record data" },
      { status: 400 }
    );
  }

  try {
    const [created] = await db
      .insert(tcRecords)
      .values({
        schoolId,
        ...parsed.data,
      })
      .returning();

    return NextResponse.json({ record: created }, { status: 201 });
  } catch (err: unknown) {
    const pgError = err as { code?: string };
    if (pgError?.code === "23505") {
      return NextResponse.json(
        { error: "A Transfer Certificate with this TC Number already exists for your school" },
        { status: 409 }
      );
    }
    console.error("Create TC error:", err);
    return NextResponse.json({ error: "Failed to save TC record" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getSession();
  const schoolId = getSchoolScope(session, ["school_admin"]);
if (!schoolId) {
  return NextResponse.json(
    { error: "Only school admin can verify or delete TC records" },
    { status: 403 }
  );
}

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = toggleTcVerifiedSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(tcRecords)
    .set({ isVerified: parsed.data.isVerified })
    .where(and(eq(tcRecords.id, parsed.data.id), eq(tcRecords.schoolId, schoolId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "TC record not found" }, { status: 404 });
  }

  return NextResponse.json({ record: updated });
}

export async function DELETE(req: Request) {
  const session = await getSession();
  const schoolId = getSchoolScope(session, ["school_admin"]);
if (!schoolId) {
  return NextResponse.json(
    { error: "Only school admin can verify or delete TC records" },
    { status: 403 }
  );
}

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = deleteTcSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid record ID" },
      { status: 400 }
    );
  }

  const [deleted] = await db
    .delete(tcRecords)
    .where(and(eq(tcRecords.id, parsed.data.id), eq(tcRecords.schoolId, schoolId)))
    .returning({ id: tcRecords.id });

  if (!deleted) {
    return NextResponse.json({ error: "TC record not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}