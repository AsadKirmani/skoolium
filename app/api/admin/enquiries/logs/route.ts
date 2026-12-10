import { db } from "@/prisma/db";
import { jsonError, jsonOk, parseJsonBody, parseUuid } from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { createEnquiryLogSchema } from "@/lib/validators";

export async function GET(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "crm_manager"],
    module: "admissionCrm",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const enquiryIdParam = new URL(req.url).searchParams.get("enquiryId");
  const parsedId = parseUuid(enquiryIdParam, "enquiry ID");
  if (!parsedId.ok) return parsedId.response;

  const schoolId = auth.session.schoolId;

  const enquiry = await db.orm.public.AdmissionEnquiries.select("id")
    .where({ id: parsedId.id, schoolId })
    .first();

  if (!enquiry) {
    return jsonError("Enquiry not found", 404);
  }

  const logs = await db.orm.public.EnquiryLogs.where({
    schoolId,
    enquiryId: enquiry.id,
  })
    .orderBy((l) => l.createdAt.desc())
    .all();

  return jsonOk({ logs });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    roles: ["school_admin", "crm_manager"],
    module: "admissionCrm",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = createEnquiryLogSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid log payload",
      400,
    );
  }

  const schoolId = auth.session.schoolId;
  const userId = auth.session.userId;
  const { enquiryId, action, remark, nextFollowUpAt } = parsed.data;

  const enquiry = await db.orm.public.AdmissionEnquiries.select("id")
    .where({ id: enquiryId, schoolId })
    .first();

  if (!enquiry) {
    return jsonError("Enquiry not found", 404);
  }

  const created = await db.transaction(async (tx) => {
    const log = await tx.orm.public.EnquiryLogs.create({
      schoolId,
      enquiryId,
      userId,
      action,
      remark,
      nextFollowUpAt: nextFollowUpAt ?? null,
    });

    if (nextFollowUpAt instanceof Date) {
      await tx.orm.public.AdmissionEnquiries.where({
        id: enquiryId,
        schoolId,
      }).update({
        updatedAt: new Date(),
        nextFollowUpAt,
      });
    }

    return log;
  });

  return jsonOk({ log: created }, 201);
}