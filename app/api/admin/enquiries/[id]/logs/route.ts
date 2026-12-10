import { z } from "zod";
import { db } from "@/prisma/db";
import { jsonError, jsonOk, parseJsonBody, parseUuid } from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { MANUAL_LOG_ACTIONS } from "@/lib/validators";

const createLogSchema = z
  .object({
    action: z.enum(MANUAL_LOG_ACTIONS).default("note"),
    remark: z.string().trim().min(2, "Remark is too short").max(1000),
  })
  .strict();

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  try {
    const auth = await requireAdmin({
      roles: ["school_admin", "crm_manager"],
      module: "admissionCrm",
    });
    if (!auth.ok) return auth.response;

    if (!auth.session.schoolId) {
      return jsonError("School scope missing", 403);
    }

    const { id } = await context.params;
    const parsedId = parseUuid(id, "enquiry ID");
    if (!parsedId.ok) return parsedId.response;

    const schoolId = auth.session.schoolId;

    const enquiry = await db.orm.public.AdmissionEnquiries.select("id")
      .where({ id: parsedId.id, schoolId })
      .first();

    if (!enquiry) {
      return jsonError("Enquiry not found", 404);
    }

    const rawLogs = await db.orm.public.EnquiryLogs.select(
      "id",
      "action",
      "remark",
      "createdAt",
    )
      .include("user", (u) => u.select("name"))
      .where({ enquiryId: enquiry.id, schoolId })
      .orderBy((l) => l.createdAt.desc())
      .all();

    const logs = rawLogs.map((l) => ({
      id: l.id,
      action: l.action,
      remark: l.remark,
      createdAt: l.createdAt,
      actorName: l.user?.name ?? "Staff",
    }));

    return jsonOk({ logs });
  } catch (err) {
    console.error("GET enquiry logs error:", err);
    return jsonError("Failed to load follow-up logs", 500);
  }
}

export async function POST(req: Request, context: RouteContext) {
  try {
    const auth = await requireAdmin({
      roles: ["school_admin", "crm_manager"],
      module: "admissionCrm",
    });
    if (!auth.ok) return auth.response;

    if (!auth.session.schoolId) {
      return jsonError("School scope missing", 403);
    }

    const { id } = await context.params;
    const parsedId = parseUuid(id, "enquiry ID");
    if (!parsedId.ok) return parsedId.response;

    const body = await parseJsonBody(req);
    if (!body.ok) return body.response;

    const parsed = createLogSchema.safeParse(body.data);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message || "Invalid log payload",
        400,
      );
    }

    const schoolId = auth.session.schoolId;
    const userId = auth.session.userId;

    const enquiry = await db.orm.public.AdmissionEnquiries.select("id")
      .where({ id: parsedId.id, schoolId })
      .first();

    if (!enquiry) {
      return jsonError("Enquiry not found", 404);
    }

    const created = await db.transaction(async (tx) => {
      const log = await tx.orm.public.EnquiryLogs.create({
        schoolId,
        enquiryId: enquiry.id,
        userId,
        action: parsed.data.action,
        remark: parsed.data.remark,
      });

      await tx.orm.public.AdmissionEnquiries.where({
        id: enquiry.id,
        schoolId,
      }).update({ updatedAt: new Date() });

      return log;
    });

    return jsonOk(
      {
        log: {
          id: created.id,
          action: created.action,
          remark: created.remark,
          createdAt: created.createdAt,
          actorName: auth.session.name ?? "Staff",
        },
      },
      201,
    );
  } catch (err) {
    console.error("POST enquiry log error:", err);
    return jsonError("Failed to save follow-up log", 500);
  }
}