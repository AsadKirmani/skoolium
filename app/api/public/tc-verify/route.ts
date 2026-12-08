import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { getClientIp, checkDistributedRateLimit } from "@/lib/rate-limit";
import { requirePublicTenant } from "@/lib/guards";

const tcVerifyBodySchema = z
  .object({
    tcNumber: z.string().trim().min(1, "TC number is required").max(80),
    admissionNo: z
      .string()
      .trim()
      .min(1, "Admission number is required")
      .max(80),
  })
  .strict();

/**
 * Escapes PostgreSQL LIKE/ILIKE wildcard metacharacters (\, %, _)
 * so user input matches literally while remaining case-insensitive.
 */
function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function maskStudentName(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => {
      if (part.length <= 2) return part[0] + "*";
      return `${part[0]}${"*".repeat(part.length - 2)}${part.at(-1)}`;
    })
    .join(" ");
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rate = await checkDistributedRateLimit(
    `tc-verify:ip:${ip}`,
    10,
    15 * 60 * 1000,
  );

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSec),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 },
    );
  }

  const parsed = tcVerifyBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid lookup details" },
      { status: 400 },
    );
  }

  const tenant = await requirePublicTenant(req, { module: "tcVerification" });
  if (!tenant.ok) return tenant.response;

  const safeTcNumber = escapeLikePattern(parsed.data.tcNumber);
  const safeAdmissionNo = escapeLikePattern(parsed.data.admissionNo);

  const record = await db.orm.public.TcRecords.select(
    "tcNumber",
    "studentName",
    "classLastStudied",
    "issueDate",
    "isVerified",
  )
    .where((t) =>
      and(
        t.schoolId.eq(tenant.school.id),
        t.isVerified.eq(true),
        t.tcNumber.ilike(safeTcNumber),
        t.admissionNo.ilike(safeAdmissionNo),
      ),
    )
    .first();

  if (!record) {
    return NextResponse.json(
      {
        error:
          "No matching verified Transfer Certificate found for the provided details.",
      },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      record: {
        tcNumber: record.tcNumber,
        studentName: maskStudentName(record.studentName),
        classLastStudied: record.classLastStudied,
        issueDate: record.issueDate,
        isVerified: record.isVerified,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
