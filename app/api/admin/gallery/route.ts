import { NextResponse } from "next/server";
import {
  createGalleryItemSchema,
  updateGalleryItemSchema,
} from "@/lib/validators";
import { requireAdmin } from "@/lib/guards";
import { jsonError, jsonOk, parseDeleteId } from "@/lib/api-helpers";
import { cleanupPublicAsset } from "@/lib/storage";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET() {
  const auth = await requireAdmin({
    permission: "cms.content.view",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const items = await auth.tenantDb.orm.public.GalleryItems.orderBy((g) =>
    g.createdAt.desc(),
  ).all();

  return NextResponse.json({ items }, { headers: NO_STORE_HEADERS });
}

export async function POST(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const parsed = createGalleryItemSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid gallery item" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const created = await auth.tenantDb.orm.public.GalleryItems.create({
    title: parsed.data.title,
    category: parsed.data.category,
    eventDate: parsed.data.eventDate ?? null,
    imageUrl: parsed.data.imageUrl,
    isPublished: parsed.data.isPublished,
  });

  return NextResponse.json(created, {
    status: 201,
    headers: NO_STORE_HEADERS,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin({
    permission: "cms.content.write",
  });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const parsed = updateGalleryItemSchema.safeParse(
    await req.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { id, title, category, eventDate, imageUrl, isPublished } = parsed.data;
  const schoolId = auth.session.schoolId;

  const existing = await auth.tenantDb.orm.public.GalleryItems.select(
    "id",
    "imageUrl",
  )
    .where({ id })
    .first();

  if (!existing) {
    return NextResponse.json(
      { error: "Gallery item not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const updates: {
    title?: string;
    category?: string;
    eventDate?: string | null;
    imageUrl?: string;
    isPublished?: boolean;
  } = {};

  if (title !== undefined) updates.title = title;
  if (category !== undefined) updates.category = category;
  if (eventDate !== undefined) updates.eventDate = eventDate;
  if (imageUrl !== undefined) updates.imageUrl = imageUrl;
  if (isPublished !== undefined) updates.isPublished = isPublished;

  const updated = await auth.tenantDb.orm.public.GalleryItems.where({
    id,
  }).update(updates);

  if (!updated) {
    return NextResponse.json(
      { error: "Gallery item not found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  if (
    imageUrl !== undefined &&
    existing.imageUrl &&
    existing.imageUrl !== imageUrl
  ) {
    await cleanupPublicAsset(schoolId, existing.imageUrl, "gallery");
  }

  return NextResponse.json({ item: updated }, { headers: NO_STORE_HEADERS });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin({ permission: "cms.content.delete" });
  if (!auth.ok) return auth.response;

  if (!auth.session.schoolId || !auth.tenantDb) {
    return jsonError("School scope missing", 403);
  }

  const target = await parseDeleteId(req, "gallery item ID");
  if (!target.ok) return target.response;

  const schoolId = auth.session.schoolId;

  try {
    const existing = await auth.tenantDb.orm.public.GalleryItems.select(
      "id",
      "imageUrl",
    )
      .where({ id: target.id })
      .first();

    if (!existing) {
      return jsonError("Gallery item not found", 404);
    }

    await auth.tenantDb.orm.public.GalleryItems.where({
      id: existing.id,
    }).delete();

    await cleanupPublicAsset(schoolId, existing.imageUrl, "gallery");

    return jsonOk({ ok: true });
  } catch (err) {
    console.error("DELETE gallery error:", err);
    return jsonError("Failed to delete gallery item", 500);
  }
}
