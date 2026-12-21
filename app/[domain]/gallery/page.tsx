import { Suspense } from "react";
import { requireTenantPage } from "@/lib/tenant";
import Image from "next/image";

interface PageProps {
  params: Promise<{ domain: string }>;
}

async function PublicGalleryContent({ params }: PageProps) {
  const { domain } = await params;
  const { school, tenantDb } = await requireTenantPage(domain);

  const items = await tenantDb.orm.public.GalleryItems.where({
    isPublished: true,
  })
    .orderBy((g) => g.createdAt.desc())
    .all();

  return (
    <section className="py-14 max-w-6xl mx-auto px-4 space-y-8">
      <div>
        <span
          style={{ color: "var(--accent)" }}
          className="text-xs font-bold uppercase tracking-[0.2em]"
        >
          Campus &amp; Events
        </span>
        <h1
          style={{
            color: "var(--primary)",
            fontFamily: "var(--font-heading), serif",
          }}
          className="text-3xl sm:text-4xl font-bold mt-1"
        >
          Photo Gallery
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          Moments from {school.name}.
        </p>
      </div>

      {items.length === 0 ? (
        <div
          style={{ borderRadius: "var(--radius)" }}
          className="bg-white border border-slate-200 p-8 text-center text-sm text-slate-500"
        >
          No photos published in gallery yet.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div
              key={item.id}
              style={{ borderRadius: "var(--radius)" }}
              className="bg-white border border-slate-200 overflow-hidden"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover"
                />
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider">
                  <span style={{ color: "var(--accent)" }}>
                    {item.category}
                  </span>
                  {item.eventDate && (
                    <span className="text-slate-400">{item.eventDate}</span>
                  )}
                </div>
                <p className="font-semibold text-slate-900 mt-1">
                  {item.title}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function PublicGalleryPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500">
          Loading gallery...
        </div>
      }
    >
      <PublicGalleryContent params={params} />
    </Suspense>
  );
}
