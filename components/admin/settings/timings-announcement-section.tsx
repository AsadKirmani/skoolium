"use client";

import { Input } from "@/components/ui/form-controls";
import type { SchoolTimings } from "@/types/school";

interface TimingsAnnouncementSectionProps {
  announcementText: string;
  timings: SchoolTimings;
  onChangeAnnouncement: (value: string) => void;
  onChangeTiming: (key: keyof SchoolTimings, value: string) => void;
}

export function TimingsAnnouncementSection({
  announcementText,
  timings,
  onChangeAnnouncement,
  onChangeTiming,
}: TimingsAnnouncementSectionProps) {
  return (
    <section
      style={{ borderRadius: "var(--radius, 0.375rem)" }}
      className="bg-white border border-slate-200 p-5 space-y-4"
    >
      <h2 className="text-sm font-bold text-slate-900">
        Timings &amp; Announcement Bar
      </h2>

      <div className="space-y-1">
        <Input
          label="Announcement Bar"
          value={announcementText}
          onChange={(e) => onChangeAnnouncement(e.target.value)}
          placeholder="Admissions Open for New Session"
        />
        <p className="text-[11px] text-slate-500">
          Leave blank to hide the announcement bar on your public website.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Input
          label="Summer Timing"
          value={timings.summer ?? ""}
          onChange={(e) => onChangeTiming("summer", e.target.value)}
          placeholder="7:30 AM – 1:30 PM"
        />

        <Input
          label="Winter Timing"
          value={timings.winter ?? ""}
          onChange={(e) => onChangeTiming("winter", e.target.value)}
          placeholder="8:30 AM – 2:30 PM"
        />

        <Input
          label="Office Timing"
          value={timings.office ?? ""}
          onChange={(e) => onChangeTiming("office", e.target.value)}
          placeholder="9:00 AM – 4:00 PM"
        />
      </div>
    </section>
  );
}