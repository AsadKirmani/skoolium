import { jsonError, jsonOk, parseJsonBody, parseUuid } from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { buildCursorPage, parseCursorPageParams } from "@/lib/pagination";
import { controlDb } from "@/lib/prisma/resolver";
import { createEnquiryLogSchema } from "@/lib/validators";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: Request, context: RouteContext) {
  try {
    const auth = await requireAdmin({
      permission: "crm.enquiries.view_all",
      module: "admissionCrm",
    });
    if (!auth.ok) return auth.response;

    const tenantDb = auth.tenantDb;
    if (!auth.session.schoolId || !tenantDb) {
      return jsonError("School scope missing", 403);
    }

    const { id } = await context.params;
    const parsedId = parseUuid(id, "enquiry ID");
    if (!parsedId.ok) return parsedId.response;

    const pageParams = parseCursorPageParams(req.url, {
      defaultLimit: 30,
      maxLimit: 100,
    });
    if (!pageParams.ok) {
      return jsonError(pageParams.error, 400);
    }

    const enquiry = await tenantDb.orm.public.AdmissionEnquiries.select("id")
      .where({ id: parsedId.id })
      .first();

    if (!enquiry) {
      return jsonError("Enquiry not found", 404);
    }

    const baseLogsQuery = tenantDb.orm.public.EnquiryLogs.select(
      "id",
      "userId",
      "action",
      "remark",
      "nextFollowUpAt",
      "createdAt",
    )
      .where({ enquiryId: enquiry.id })
      .orderBy([(l) => l.createdAt.desc(), (l) => l.id.desc()]);

    const rawLogs = await (
      pageParams.cursor
        ? baseLogsQuery.cursor(pageParams.cursor)
        : baseLogsQuery
    )
      .limit(pageParams.limit + 1)
      .all();

    const { items, nextCursor, hasMore } = buildCursorPage(
      rawLogs,
      pageParams.limit,
    );

    const userIds = Array.from(
      new Set(
        items
          .map((l) => l.userId)
          .filter(
            (uid): uid is string => typeof uid === "string" && uid.length > 0,
          ),
      ),
    );

    const userRows = await Promise.all(
      userIds.map((uid) =>
        controlDb.orm.public.Users.select("id", "name")
          .where({ id: uid })
          .first(),
      ),
    );

    const userNameMap = new Map<string, string>();
    for (const u of userRows) {
      if (u?.id && u.name) {
        userNameMap.set(u.id, u.name);
      }
    }

    const logs = items.map((l) => ({
      id: l.id,
      action: l.action,
      remark: l.remark,
      nextFollowUpAt: l.nextFollowUpAt ?? null,
      createdAt: l.createdAt,
      actorName: (l.userId ? userNameMap.get(l.userId) : undefined) ?? "Staff",
    }));

    return jsonOk({ logs, nextCursor, hasMore });
  } catch (err) {
    console.error("GET enquiry logs error:", err);
    return jsonError("Failed to load follow-up logs", 500);
  }
}

export async function POST(req: Request, context: RouteContext) {
  try {
    const auth = await requireAdmin({
      permission: "crm.enquiries.create",
      module: "admissionCrm",
    });
    if (!auth.ok) return auth.response;

    const tenantDb = auth.tenantDb;
    if (!auth.session.schoolId || !tenantDb) {
      return jsonError("School scope missing", 403);
    }

    const { id } = await context.params;
    const parsedId = parseUuid(id, "enquiry ID");
    if (!parsedId.ok) return parsedId.response;

    const body = await parseJsonBody(req);
    if (!body.ok) return body.response;

    const parsed = createEnquiryLogSchema.safeParse(body.data);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message || "Invalid log payload",
        400,
      );
    }

    const userId = auth.session.userId;
    const { action, remark, nextFollowUpAt } = parsed.data;

    const enquiry = await tenantDb.orm.public.AdmissionEnquiries.select("id")
      .where({ id: parsedId.id })
      .first();

    if (!enquiry) {
      return jsonError("Enquiry not found", 404);
    }

    const created = await tenantDb.transaction(async (tx) => {
      const log = await tx.orm.public.EnquiryLogs.create({
        enquiryId: enquiry.id,
        userId,
        action,
        remark,
        nextFollowUpAt,
      });

      await tx.orm.public.AdmissionEnquiries.where({
        id: enquiry.id,
      }).update({
        updatedAt: new Date(),
        ...(nextFollowUpAt instanceof Date ? { nextFollowUpAt } : {}),
      });

      return log;
    });

    return jsonOk(
      {
        log: {
          id: created.id,
          action: created.action,
          remark: created.remark,
          nextFollowUpAt: created.nextFollowUpAt ?? null,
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