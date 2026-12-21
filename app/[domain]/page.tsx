import Link from "next/link";
import { headers } from "next/headers";
import { requireTenantPage } from "@/lib/tenant";
import {
  isSchoolModuleActive,
  MODULE_LABELS,
  type SchoolModuleKey,
} from "@/lib/institution-capabilities";
import Image from "next/image";

interface PageProps {
  params: Promise<{ domain: string }>;
}

export default async function SchoolHomePage({ params }: PageProps) {
  const { domain } = await params;
  const [{ school, tenantDb }, headersList] = await Promise.all([
    requireTenantPage(domain),
    headers(),
  ]);

  const basePath = headersList.get("x-tenant-prefix") ?? "";
  const to = (path: string) =>
    path === "/" ? basePath || "/" : `${basePath}${path}`;

  const { enabledModules, schoolType, institutionContent } = school;

  const isActive = (mod: SchoolModuleKey) =>
    isSchoolModuleActive(schoolType, enabledModules, mod);

  const [schoolNotices, schoolAchievements, schoolGallery, featuredPrograms] =
    await Promise.all([
      tenantDb.orm.public.Notices.where({
        isPublished: true,
      })
        .orderBy((n) => n.createdAt.desc())
        .limit(5)
        .all(),

      isActive("achievements")
        ? tenantDb.orm.public.Achievements.where({
            isPublished: true,
          })
            .orderBy((a) => a.displayOrder.asc())
            .limit(8)
            .all()
        : Promise.resolve([]),

      tenantDb.orm.public.GalleryItems.where({
        isPublished: true,
      })
        .orderBy((g) => g.createdAt.desc())
        .limit(4)
        .all(),

      isActive("programs")
        ? tenantDb.orm.public.Programs.where({
            isPublished: true,
          })
            .orderBy([(p) => p.displayOrder.asc(), (p) => p.createdAt.desc()])
            .limit(3)
            .all()
        : Promise.resolve([]),
    ]);

  // Type-aware Hero badges
  const heroBadges: string[] = [];
  if (schoolType === "k12") {
    if (institutionContent?.k12?.boardName) {
      heroBadges.push(`Affiliated to ${institutionContent.k12.boardName}`);
    }
    if (institutionContent?.k12?.affiliationNumber) {
      heroBadges.push(
        `Affiliation No. ${institutionContent.k12.affiliationNumber}`,
      );
    }
  } else if (schoolType === "preschool") {
    if (institutionContent?.preschool?.teacherChildRatio) {
      heroBadges.push(
        `Ratio ${institutionContent.preschool.teacherChildRatio}`,
      );
    }
    if (institutionContent?.preschool?.daycareTimings) {
      heroBadges.push(
        `Daycare: ${institutionContent.preschool.daycareTimings}`,
      );
    }
  } else if (schoolType === "college") {
    if (institutionContent?.college?.naacGrade) {
      heroBadges.push(`NAAC Grade ${institutionContent.college.naacGrade}`);
    }
    if (institutionContent?.college?.nirfRank) {
      heroBadges.push(`NIRF ${institutionContent.college.nirfRank}`);
    }
  }

  const collegeStats =
    schoolType === "college"
      ? (institutionContent?.college?.placementStats ?? []).slice(0, 4)
      : [];

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="bg-slate-50/70 border-b border-slate-200 py-16">
        <div className="max-w-6xl mx-auto px-4">
          <span
            style={{ color: "var(--accent)" }}
            className="text-xs font-bold uppercase tracking-[0.2em]"
          >
            Welcome to
          </span>
          <h1
            style={{
              color: "var(--primary)",
              fontFamily: "var(--font-heading), serif",
            }}
            className="text-3xl sm:text-5xl font-bold mt-2 max-w-3xl leading-tight"
          >
            {school.name}
          </h1>

          {heroBadges.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {heroBadges.map((badge) => (
                <span
                  key={badge}
                  className="text-xs font-semibold px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-700"
                >
                  {badge}
                </span>
              ))}
            </div>
          )}

          {school.address && (
            <p className="mt-3 text-slate-600 text-base max-w-xl">
              {school.address}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {isActive("admissionCrm") && (
              <Link
                href={to("/admission")}
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--primary-foreground)",
                  borderRadius: "var(--radius)",
                }}
                className="px-5 py-2.5 text-sm font-semibold hover:opacity-90 transition"
              >
                Apply for Admission
              </Link>
            )}

            {schoolType === "preschool" && isActive("campusLife") ? (
              <Link
                href={to("/campus")}
                style={{
                  borderColor: "var(--primary)",
                  color: "var(--primary)",
                  borderRadius: "var(--radius)",
                }}
                className="border bg-white px-5 py-2.5 text-sm font-semibold hover:bg-slate-50 transition"
              >
                Check Age Eligibility
              </Link>
            ) : isActive("programs") ? (
              <Link
                href={to("/academics")}
                style={{
                  borderColor: "var(--primary)",
                  color: "var(--primary)",
                  borderRadius: "var(--radius)",
                }}
                className="border bg-white px-5 py-2.5 text-sm font-semibold hover:bg-slate-50 transition"
              >
                Explore {MODULE_LABELS[schoolType].programs}
              </Link>
            ) : (
              <Link
                href={to("/gallery")}
                style={{
                  borderColor: "var(--primary)",
                  color: "var(--primary)",
                  borderRadius: "var(--radius)",
                }}
                className="border bg-white px-5 py-2.5 text-sm font-semibold hover:bg-slate-50 transition"
              >
                Explore Campus
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 1.5 COLLEGE PLACEMENT HIGHLIGHTS */}
      {collegeStats.length > 0 && isActive("campusLife") && (
        <section className="py-10 border-b border-slate-200 bg-white">
          <div className="max-w-6xl mx-auto px-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {collegeStats.map((stat, idx) => (
                <div
                  key={idx}
                  style={{ borderRadius: "var(--radius)" }}
                  className="border border-slate-200 bg-slate-50/60 p-4"
                >
                  <p
                    style={{ color: "var(--primary)" }}
                    className="text-2xl font-bold"
                  >
                    {stat.value}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 1.6 FEATURED PROGRAMMES / CLASSES / COURSES */}
      {featuredPrograms.length > 0 && (
        <section className="py-14 max-w-6xl mx-auto px-4 border-b border-slate-100">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span
                style={{ color: "var(--accent)" }}
                className="text-xs font-bold uppercase tracking-[0.2em]"
              >
                Academics
              </span>
              <h2
                style={{
                  color: "var(--primary)",
                  fontFamily: "var(--font-heading), serif",
                }}
                className="text-2xl sm:text-3xl font-bold mt-1"
              >
                {MODULE_LABELS[schoolType].programs}
              </h2>
            </div>
            <Link
              href={to("/academics")}
              style={{ color: "var(--primary)" }}
              className="text-xs font-bold uppercase tracking-wider hover:underline"
            >
              View All →
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredPrograms.map((item) => (
              <div
                key={item.id}
                style={{ borderRadius: "var(--radius)" }}
                className="bg-white border border-slate-200 p-5 space-y-2"
              >
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {item.category}
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                {item.feeSummary && (
                  <p
                    style={{ color: "var(--primary)" }}
                    className="text-xs font-bold"
                  >
                    {item.feeSummary}
                  </p>
                )}
                {item.eligibility && (
                  <p className="text-xs text-slate-600">
                    Eligibility: {item.eligibility}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. NOTICE BOARD */}
      <section id="notices" className="py-14 max-w-6xl mx-auto px-4">
        <span
          style={{ color: "var(--accent)" }}
          className="text-xs font-bold uppercase tracking-[0.2em]"
        >
          Latest Updates
        </span>
        <h2
          style={{
            color: "var(--primary)",
            fontFamily: "var(--font-heading), serif",
          }}
          className="text-2xl sm:text-3xl font-bold mt-1"
        >
          Notice Board
        </h2>

        {schoolNotices.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No active notices right now.
          </p>
        ) : (
          <div
            style={{ borderRadius: "var(--radius)" }}
            className="mt-6 divide-y divide-slate-200 border border-slate-200 bg-white overflow-hidden"
          >
            {schoolNotices.map((notice) => (
              <div
                key={notice.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <span
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "var(--accent-foreground)",
                      borderRadius: "var(--radius)",
                    }}
                    className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5"
                  >
                    {notice.category}
                  </span>
                  <p className="font-medium text-slate-900 mt-1">
                    {notice.title}
                  </p>
                </div>
                <span className="text-xs text-slate-500">
                  {notice.noticeDate}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. ACHIEVEMENTS / TOPPERS */}
      {isActive("achievements") && (
        <section
          id="achievements"
          className="py-14 bg-slate-50/70 border-t border-slate-200"
        >
          <div className="max-w-6xl mx-auto px-4">
            <span
              style={{ color: "var(--accent)" }}
              className="text-xs font-bold uppercase tracking-[0.2em]"
            >
              Academic Excellence
            </span>
            <h2
              style={{
                color: "var(--primary)",
                fontFamily: "var(--font-heading), serif",
              }}
              className="text-2xl sm:text-3xl font-bold mt-1"
            >
              Our Achievers &amp; Toppers
            </h2>

            {schoolAchievements.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Achievements will appear here once added from the Admin Panel.
              </p>
            ) : (
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {schoolAchievements.map((item) => (
                  <div
                    key={item.id}
                    style={{ borderRadius: "var(--radius)" }}
                    className="bg-white border border-slate-200 p-3"
                  >
                    <div
                      style={{ borderRadius: "var(--radius)" }}
                      className="relative rounded-lg aspect-[3/4] bg-slate-100 overflow-hidden mb-3"
                    >
                      {item.imageUrl && (
                        <Image
                          src={item.imageUrl}
                          alt={item.studentName}
                          fill
                          sizes="(max-width: 640px) 50vw, 25vw"
                          className="object-cover object-top"
                        />
                      )}
                    </div>
                    <p
                      style={{
                        color: "var(--primary)",
                        fontFamily: "var(--font-heading), serif",
                      }}
                      className="font-bold"
                    >
                      {item.scoreOrTitle}
                    </p>
                    <p className="text-sm font-semibold text-slate-800">
                      {item.studentName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.groupLabel} • {item.session}
                    </p>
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
              <span
                style={{ color: "var(--accent)" }}
                className="text-xs font-bold uppercase tracking-[0.2em]"
              >
                Campus Life
              </span>
              <h2
                style={{
                  color: "var(--primary)",
                  fontFamily: "var(--font-heading), serif",
                }}
                className="text-2xl sm:text-3xl font-bold mt-1"
              >
                Photo Gallery
              </h2>
            </div>
            <Link
              href={to("/gallery")}
              style={{ color: "var(--primary)" }}
              className="text-xs font-bold uppercase tracking-wider hover:underline"
            >
              View All →
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {schoolGallery.map((img) => (
              <div
                key={img.id}
                style={{ borderRadius: "var(--radius)" }}
                className="border border-slate-200 p-2 bg-white"
              >
                <div
                  style={{ borderRadius: "var(--radius)" }}
                  className="relative aspect-[4/3] bg-slate-100 overflow-hidden"
                >
                  <Image
                    src={img.imageUrl}
                    alt={img.title}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover"
                  />
                </div>
                <p className="text-xs font-semibold text-slate-800 mt-2 truncate">
                  {img.title}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
