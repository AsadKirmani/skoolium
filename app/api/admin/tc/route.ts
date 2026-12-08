import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const safeUrlOrPathSchema = z
  .string()
  .trim()
  .max(500, "URL is too long")
  .refine(
    (val) => {
      if (val.startsWith("/")) return !val.startsWith("//");
      try {
        return new URL(val).protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid https:// URL or relative /path" },
  );

const createTcSchema = z
  .object({
    tcNumber: z
      .string()
      .trim()
      .min(1, "TC number is required")
      .max(80)
      .transform((v) => v.replace(/\s+/g, " ")),
    admissionNo: z
      .string()
      .trim()
      .min(1, "Admission number is required")
      .max(80)
      .transform((v) => v.replace(/\s+/g, " ")),
    studentName: z.string().trim().min(2, "Student name is required").max(120),
    fatherName: z.string().trim().min(2, "Father's name is required").max(120),
    classLastStudied: z
      .string()
      .trim()
      .min(1, "Class last studied is required")
      .max(50),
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

export async function GET() {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  const records = await db.orm.public.TcRecords.where({
    schoolId: auth.session.schoolId!,
  })
    .orderBy((t) => t.createdAt.desc())
    .all();

  return NextResponse.json({ records }, { headers: NO_STORE_HEADERS });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = createTcSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid TC record data" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const created = await db.orm.public.TcRecords.create({
      schoolId: auth.session.schoolId!,
      ...parsed.data,
    });

    return NextResponse.json(
      { record: created },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (err: unknown) {
    const pgError = err as { code?: string; cause?: { code?: string } };
    if (pgError?.code === "23505" || pgError?.cause?.code === "23505") {
      return NextResponse.json(
        {
          error:
            "A Transfer Certificate with this TC Number already exists for your school",
        },
        { status: 409, headers: NO_STORE_HEADERS },
      );
    }
    console.error("Create TC error:", err);
    return NextResponse.json(
      { error: "Failed to save TC record" },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const parsed = toggleTcVerifiedSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const updated = await db.orm.public.TcRecords.where({
    id: parsed.data.id,
    schoolId: auth.session.schoolId!,
  }).update({ isVerified: parsed.data.isVerified });

  if (!updated) {
    return NextResponse.json(
      { error: "TC record not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json({ record: updated }, { headers: NO_STORE_HEADERS });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "cms_manager"],
    module: "tcVerification",
  });
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const queryId = new URL(req.url).searchParams.get("id");
  const candidate =
    body && typeof body === "object" ? body : queryId ? { id: queryId } : null;

  const parsed = deleteTcSchema.safeParse(candidate);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid record ID" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const deleted = await db.orm.public.TcRecords.where({
    id: parsed.data.id,
    schoolId: auth.session.schoolId!,
  }).delete();

  if (!deleted) {
    return NextResponse.json(
      { error: "TC record not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
}