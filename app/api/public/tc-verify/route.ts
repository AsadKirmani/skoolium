import { z } from "zod";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { getClientIp, checkDistributedRateLimit } from "@/lib/rate-limit";
import { requirePublicTenant } from "@/lib/guards";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";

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
    return jsonError(
      "Too many verification attempts. Please try again later.",
      429,
      { "Retry-After": String(rate.retryAfterSec) },
    );
  }

  try {
    const tenant = await requirePublicTenant(req, { module: "tcVerification" });
    if (!tenant.ok) return tenant.response;

    const body = await parseJsonBody(req);
    if (!body.ok) return body.response;

    const parsed = tcVerifyBodySchema.safeParse(body.data);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message || "Invalid lookup details",
        400,
      );
    }

    const schoolRate = await checkDistributedRateLimit(
      `tc-verify:school:${tenant.school.id}`,
      60,
      15 * 60 * 1000,
    );
    if (!schoolRate.allowed) {
      return jsonError(
        "Too many verification attempts right now. Please try shortly.",
        429,
        { "Retry-After": String(schoolRate.retryAfterSec) },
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
      return jsonError(
        "No matching verified Transfer Certificate found for the provided details.",
        404,
      );
    }

    return jsonOk({
      record: {
        tcNumber: record.tcNumber,
        studentName: maskStudentName(record.studentName),
        classLastStudied: record.classLastStudied,
        issueDate: record.issueDate,
        isVerified: record.isVerified,
      },
    });
  } catch (err) {
    console.error("TC verification error:", err);
    return jsonError("Unable to verify Transfer Certificate right now.", 500);
  }
}
