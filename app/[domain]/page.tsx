import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, and, desc, asc } from "drizzle-orm";
import { db } from "@/db";
import { notices, achievements, galleryItems } from "@/db/schema";
import { getSchoolByDomain } from "@/lib/tenant";

interface PageProps {
  params: Promise<{ domain: string }>;
}

async function SchoolHomeContent({ params }: PageProps) {
  const { domain } = await params;
  const school = await getSchoolByDomain(domain);

  if (!school) notFound();

  const { enabledModules } = school;

  const [schoolNotices, schoolAchievements, schoolGallery] = await Promise.all([
    db
      .select()
      .from(notices)
      .where(and(eq(notices.schoolId, school.id), eq(notices.isPublished, true)))
      .orderBy(desc(notices.createdAt))
      .limit(5),

    enabledModules.achievements
      ? db
          .select()
          .from(achievements)
          .where(eq(achievements.schoolId, school.id))
          .orderBy(asc(achievements.displayOrder))
          .limit(8)
      : Promise.resolve([]),

    db
      .select()
      .from(galleryItems)
      .where(eq(galleryItems.schoolId, school.id))
      .orderBy(desc(galleryItems.createdAt))
      .limit(4),
  ]);

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="bg-surface border-b border-slate-200 py-16">
        <div className="max-w-6xl mx-auto px-4">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
            Welcome to
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary mt-2 max-w-3xl leading-tight">
            {school.name}
          </h1>
          {school.address && (
            <p className="mt-3 text-slate-600 text-base max-w-xl">{school.address}</p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {enabledModules.admissionCrm && (
              <Link
                href="/admission"
                className="bg-primary text-white px-5 py-2.5 rounded-md text-sm font-semibold hover:opacity-90 transition"
              >
                Apply for Admission
              </Link>
            )}
            <Link
              href="/gallery"
              className="border border-primary text-primary px-5 py-2.5 rounded-md text-sm font-semibold hover:bg-primary/5 transition"
            >
              Explore Campus
            </Link>
          </div>
        </div>
      </section>

      {/* 2. NOTICE BOARD */}
      <section id="notices" className="py-14 max-w-6xl mx-auto px-4">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
          Latest Updates
        </span>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mt-1">
          Notice Board
        </h2>

        {schoolNotices.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No active notices right now.</p>
        ) : (
          <div className="mt-6 divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
            {schoolNotices.map((notice) => (
              <div key={notice.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-surface text-accent">
                    {notice.category}
                  </span>
                  <p className="font-medium text-slate-900 mt-1">{notice.title}</p>
                </div>
                <span className="text-xs text-slate-500">{notice.noticeDate}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. ACHIEVEMENTS / TOPPERS */}
      {enabledModules.achievements && (
        <section id="achievements" className="py-14 bg-surface/60 border-t border-slate-200">
          <div className="max-w-6xl mx-auto px-4">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              Academic Excellence
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mt-1">
              Our Achievers &amp; Toppers
            </h2>

            {schoolAchievements.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Achievements will appear here once added from the Admin Panel.
              </p>
            ) : (
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {schoolAchievements.map((item) => (
                  <div key={item.id} className="bg-white border border-slate-200 rounded-lg p-3">
                    <div className="aspect-[3/4] bg-surface rounded overflow-hidden mb-3">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.studentName}
                          className="w-full h-full object-cover object-top"
                        />
                      )}
                    </div>
                    <p className="font-serif font-bold text-primary">{item.scoreOrTitle}</p>
                    <p className="text-sm font-semibold text-slate-800">{item.studentName}</p>
                    <p className="text-xs text-slate-500">{item.groupLabel} • {item.session}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. GALLERY PREVIEW */}
      {schoolGallery.length > 0 && (
        <section className="py-14 max-w-6xl mx-auto px-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
                Campus Life
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mt-1">
                Photo Gallery
              </h2>
            </div>
            <Link href="/gallery" className="text-xs font-bold uppercase tracking-wider text-primary hover:underline">
              View All →
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {schoolGallery.map((img) => (
              <div key={img.id} className="border border-slate-200 rounded-lg p-2 bg-white">
                <div className="aspect-[4/3] bg-surface rounded overflow-hidden">
                  <img src={img.imageUrl} alt={img.title} className="w-full h-full object-cover" />
                </div>
                <p className="text-xs font-semibold text-slate-800 mt-2 truncate">{img.title}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function SchoolHomePage({ params }: PageProps) {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-slate-500">Loading school...</div>}>
      <SchoolHomeContent params={params} />
    </Suspense>
  );
}