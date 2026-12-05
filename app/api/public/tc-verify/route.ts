import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { getClientIp, checkDistributedRateLimit } from "@/lib/rate-limit";

const tcVerifyQuerySchema = z.object({
  schoolId: z.string().uuid("Invalid school reference"),
  tcNumber: z.string().trim().min(1, "TC number is required").max(80),
  admissionNo: z.string().trim().min(1, "Admission number is required").max(80),
});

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

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const rate = await checkDistributedRateLimit(`tc-verify:ip:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  const { searchParams } = new URL(req.url);
  const parsed = tcVerifyQuerySchema.safeParse({
    schoolId: searchParams.get("schoolId") ?? "",
    tcNumber: searchParams.get("tcNumber") ?? "",
    admissionNo: searchParams.get("admissionNo") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid lookup details" },
      { status: 400 }
    );
  }

  const { schoolId, tcNumber, admissionNo } = parsed.data;

  const school = await db.orm.public.Schools
    .select("id", "enabledModules")
    .where({ id: schoolId, isActive: true })
    .first();

  const enabledModules = school?.enabledModules as { tcVerification?: boolean } | null;
  if (!school || !enabledModules?.tcVerification) {
    return NextResponse.json(
      { error: "TC verification is currently unavailable for this school" },
      { status: 403 }
    );
  }

  const record = await db.orm.public.TcRecords
    .select(
      "tcNumber",
      "studentName",
      "classLastStudied",
      "issueDate",
      "fileUrl",
      "isVerified"
    )
    .where((t) =>
      and(
        t.schoolId.eq(school.id),
        t.isVerified.eq(true),
        t.tcNumber.ilike(tcNumber),
        t.admissionNo.ilike(admissionNo)
      )
    )
    .first();

  if (!record) {
    return NextResponse.json(
      { error: "No matching verified Transfer Certificate found for the provided details." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    record: {
      tcNumber: record.tcNumber,
      studentName: maskStudentName(record.studentName),
      classLastStudied: record.classLastStudied,
      issueDate: record.issueDate,
      fileUrl: record.fileUrl,
      isVerified: record.isVerified,
    },
  });
}
