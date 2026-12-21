import Image from "next/image";
import { FiAward } from "react-icons/fi";

export interface PublicAchievement {
  id: string;
  groupLabel: string;
  session: string;
  studentName: string;
  scoreOrTitle: string;
  rankBadge: string | null;
  imageUrl: string | null;
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function AchievementsSection({ items }: { items: PublicAchievement[] }) {
  if (items.length === 0) return null;

  // Preserve DB displayOrder while grouping by groupLabel
  const grouped = new Map<string, PublicAchievement[]>();
  for (const item of items) {
    const list = grouped.get(item.groupLabel) ?? [];
    list.push(item);
    grouped.set(item.groupLabel, list);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-1.5">
        <p
          style={{ color: "var(--primary, #112b4f)" }}
          className="text-xs font-bold uppercase tracking-wider"
        >
          Hall of Fame
        </p>
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Achievements &amp; Toppers
        </h2>
      </div>

      <div className="space-y-10">
        {Array.from(grouped.entries()).map(([groupLabel, groupItems]) => (
          <div key={groupLabel} className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
                <FiAward
                  style={{ color: "var(--primary, #112b4f)" }}
                  className="h-4 w-4 shrink-0"
                />
                <span>{groupLabel}</span>
              </h3>
              <span className="text-xs font-medium text-slate-500">
                {groupItems[0]?.session}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {groupItems.map((item) => (
                <article
                  key={item.id}
                  style={{ borderRadius: "var(--radius, 0.5rem)" }}
                  className="overflow-hidden border border-slate-200 bg-white flex flex-col"
                >
                  <div className="relative h-44 overflow-hidden bg-slate-100 flex items-center justify-center">
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.studentName}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover object-top"
                      />
                    ) : (
                      <span
                        style={{ color: "var(--primary, #112b4f)" }}
                        className="text-2xl font-bold opacity-60"
                      >
                        {getInitials(item.studentName)}
                      </span>
                    )}

                    {item.rankBadge && (
                      <span
                        style={{
                          backgroundColor: "var(--accent, #92400e)",
                          color: "var(--accent-foreground, #ffffff)",
                          borderRadius: "var(--radius, 0.375rem)",
                        }}
                        className="absolute right-2.5 top-2.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm"
                      >
                        {item.rankBadge}
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-1">
                    <h4 className="text-sm font-bold text-slate-900">
                      {item.studentName}
                    </h4>
                    <p
                      style={{ color: "var(--primary, #112b4f)" }}
                      className="text-xs font-semibold"
                    >
                      {item.scoreOrTitle}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Session {item.session}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
