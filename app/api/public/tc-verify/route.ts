import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { getClientIp, checkDistributedRateLimit } from "@/lib/rate-limit";
import { requirePublicTenant } from "@/lib/guards";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const tcVerifyBodySchema = z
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
  })
  .strict();

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function maskStudentName(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => {
      if (part.length <= 2) return `${part[0]}*`;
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
          ...NO_STORE_HEADERS,
          "Retry-After": String(rate.retryAfterSec),
        },
      },
    );
  }

  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const parsed = tcVerifyBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid lookup details" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const tenant = await requirePublicTenant(req, { module: "tcVerification" });
    if (!tenant.ok) return tenant.response;

    const schoolRate = await checkDistributedRateLimit(
      `tc-verify:school:${tenant.school.id}`,
      60,
      15 * 60 * 1000,
    );
    if (!schoolRate.allowed) {
      return NextResponse.json(
        { error: "Too many verification attempts right now. Please try shortly." },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(schoolRate.retryAfterSec),
          },
        },
      );
    }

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
        { status: 404, headers: NO_STORE_HEADERS },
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
      { headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error("TC verification error:", err);
    return NextResponse.json(
      { error: "Unable to verify Transfer Certificate right now." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}