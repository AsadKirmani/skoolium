import { z } from "zod";
import { jsonError, jsonOk, parseJsonBody } from "@/lib/api-helpers";
import { requireAdmin } from "@/lib/guards";
import { admissionStageSchema } from "@/lib/validators";

const createStageSchema = admissionStageSchema.extend({
  sortOrder: z.number().int().min(1).max(1000).optional(),
});

const updateStageSchema = admissionStageSchema.extend({
  id: z.string().uuid("Invalid stage ID"),
});

const reorderStagesSchema = z
  .object({
    reorder: z
      .array(
        z.object({
          id: z.string().uuid("Invalid stage ID"),
          sortOrder: z.number().int().min(1).max(1000),
        }),
      )
      .min(2, "At least two stages are required to reorder"),
  })
  .strict();

const deleteStageSchema = z
  .object({
    id: z.string().uuid("Invalid stage ID"),
  })
  .strict();

function serializeStage(
  stage: {
    id: string;
    name: string;
    position: number;
    isFinal: boolean;
  },
  enquiryCount: number,
) {
  return {
    id: stage.id,
    name: stage.name,
    position: stage.position,
    sortOrder: stage.position,
    isFinal: stage.isFinal,
    isTerminal: stage.isFinal,
    isAdmitted: stage.isFinal,
    isDefault: false,
    enquiryCount,
  };
}

export async function GET() {
  const auth = await requireAdmin({
    permission: "crm.stages.manage",
    module: "admissionCrm",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const [stages, enquiryRefs] = await Promise.all([
    auth.tenantDb.orm.public.CrmStages.orderBy((s) => s.position.asc()).all(),
    auth.tenantDb.orm.public.AdmissionEnquiries.select("stageId").all(),
  ]);

  const countsByStage = new Map<string, number>();
  for (const row of enquiryRefs) {
    if (row.stageId) {
      countsByStage.set(row.stageId, (countsByStage.get(row.stageId) ?? 0) + 1);
    }
  }

  return jsonOk({
    stages: stages.map((stage) =>
      serializeStage(stage, countsByStage.get(stage.id) ?? 0),
    ),
  });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    permission: "crm.stages.manage",
    module: "admissionCrm",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = createStageSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid stage payload",
      400,
    );
  }

  const existing = await auth.tenantDb.orm.public.CrmStages.select(
    "id",
    "name",
    "position",
  ).all();

  const normalizedName = parsed.data.name.toLowerCase();
  if (existing.some((s) => s.name.trim().toLowerCase() === normalizedName)) {
    return jsonError("A stage with this name already exists", 409);
  }

  // Always compute next position from max existing to avoid unique index collisions
  const maxPos = existing.reduce((max, s) => Math.max(max, s.position), 0);
  const nextPosition = maxPos + 1;

  const created = await auth.tenantDb.orm.public.CrmStages.create({
    name: parsed.data.name,
    position: nextPosition,
    isFinal: Boolean(parsed.data.isTerminal || parsed.data.isAdmitted),
  });

  return jsonOk({ stage: serializeStage(created, 0) }, 201);
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    permission: "crm.stages.manage",
    module: "admissionCrm",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  // Branch 1: Reorder stages
  if (body.data && typeof body.data === "object" && "reorder" in body.data) {
    const parsedReorder = reorderStagesSchema.safeParse(body.data);
    if (!parsedReorder.success) {
      return jsonError(
        parsedReorder.error.issues[0]?.message || "Invalid reorder payload",
        400,
      );
    }

    const items = parsedReorder.data.reorder;
    const uniqueIds = new Set(items.map((item) => item.id));
    if (uniqueIds.size !== items.length) {
      return jsonError("Duplicate stage IDs in reorder request", 400);
    }

    const allStages = await auth.tenantDb.orm.public.CrmStages.select(
      "id",
      "position",
    ).all();
    const existingPositions = new Map(allStages.map((s) => [s.id, s.position]));

    for (const item of items) {
      if (!existingPositions.has(item.id)) {
        return jsonError("One or more stages were not found", 404);
      }
    }

    const finalPositions = new Map(existingPositions);
    for (const item of items) {
      finalPositions.set(item.id, item.sortOrder);
    }
    if (new Set(finalPositions.values()).size !== finalPositions.size) {
      return jsonError("Stage positions must be unique", 400);
    }

    // 2-step swap inside a transaction to satisfy crm_stages_position_idx unique constraint
    await auth.tenantDb.transaction(async (tx) => {
      for (let i = 0; i < items.length; i++) {
        await tx.orm.public.CrmStages.where({ id: items[i].id }).update({
          position: -(i + 1) - 1_000_000,
        });
      }
      for (const item of items) {
        await tx.orm.public.CrmStages.where({ id: item.id }).update({
          position: item.sortOrder,
        });
      }
    });

    return jsonOk({ reordered: true });
  }

  // Branch 2: Update stage details
  const parsedUpdate = updateStageSchema.safeParse(body.data);
  if (!parsedUpdate.success) {
    return jsonError(
      parsedUpdate.error.issues[0]?.message || "Invalid stage update payload",
      400,
    );
  }

  const { id, name, isAdmitted, isTerminal } = parsedUpdate.data;

  const allStages = await auth.tenantDb.orm.public.CrmStages.select(
    "id",
    "name",
  ).all();

  if (!allStages.some((s) => s.id === id)) {
    return jsonError("Admission stage not found", 404);
  }

  const normalizedName = name.toLowerCase();
  if (
    allStages.some(
      (s) => s.id !== id && s.name.trim().toLowerCase() === normalizedName,
    )
  ) {
    return jsonError("A stage with this name already exists", 409);
  }

  const updated = await auth.tenantDb.orm.public.CrmStages.where({
    id,
  }).update({
    name,
    isFinal: Boolean(isTerminal || isAdmitted),
  });

  if (!updated) {
    return jsonError("Admission stage not found", 404);
  }

  const linkedEnquiries =
    await auth.tenantDb.orm.public.AdmissionEnquiries.select("id")
      .where({ stageId: id })
      .all();

  return jsonOk({ stage: serializeStage(updated, linkedEnquiries.length) });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({
    permission: "crm.stages.manage",
    module: "admissionCrm",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;

  const parsed = deleteStageSchema.safeParse(body.data);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message || "Invalid stage ID",
      400,
    );
  }

  const { id } = parsed.data;

  const allStages = await auth.tenantDb.orm.public.CrmStages.select("id").all();
  if (!allStages.some((s) => s.id === id)) {
    return jsonError("Admission stage not found", 404);
  }
  if (allStages.length <= 1) {
    return jsonError("At least one admission stage must remain", 400);
  }

  const linkedEnquiry =
    await auth.tenantDb.orm.public.AdmissionEnquiries.select("id")
      .where({ stageId: id })
      .first();

  if (linkedEnquiry) {
    return jsonError(
      "Move existing enquiries out of this stage before deleting it",
      409,
    );
  }

  await auth.tenantDb.orm.public.CrmStages.where({ id }).delete();

  return jsonOk({ deleted: true, id });
}
