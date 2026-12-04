import { NextResponse } from "next/server";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { schools, tcRecords } from "@/db/schema";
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

  const [school] = await db
    .select({ id: schools.id, enabledModules: schools.enabledModules })
    .from(schools)
    .where(and(eq(schools.id, schoolId), eq(schools.isActive, true)))
    .limit(1);

  if (!school || !school.enabledModules.tcVerification) {
    return NextResponse.json(
      { error: "TC verification is currently unavailable for this school" },
      { status: 403 }
    );
  }

  const [record] = await db
    .select({
      tcNumber: tcRecords.tcNumber,
      studentName: tcRecords.studentName,
      classLastStudied: tcRecords.classLastStudied,
      issueDate: tcRecords.issueDate,
      fileUrl: tcRecords.fileUrl,
      isVerified: tcRecords.isVerified,
    })
    .from(tcRecords)
    .where(
      and(
        eq(tcRecords.schoolId, school.id),
        eq(tcRecords.isVerified, true),
        sql`lower(${tcRecords.tcNumber}) = lower(${tcNumber})`,
        sql`lower(${tcRecords.admissionNo}) = lower(${admissionNo})`
      )
    )
    .limit(1);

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