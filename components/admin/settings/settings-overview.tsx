"use client";

import {
  INSTITUTION_CAPABILITIES,
  isModuleAllowedForType,
} from "@/lib/institution-capabilities";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { StatusBadge } from "@/components/admin/shared";
import {
  isSafeGoogleMapPreviewUrl,
  OPTIONAL_MODULES_LIST,
} from "./settings-helpers";
import type { OptionalModuleKey, SchoolSettings } from "./types";
import Image from "next/image";

export type SettingsSection = "branding" | "contact" | "timings";

interface SettingsOverviewProps {
  data: SchoolSettings;
  togglingModule: OptionalModuleKey | null;
  onEditSection: (section: SettingsSection) => void;
  onToggleModule: (key: OptionalModuleKey, checked: boolean) => void;
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  const clean = value?.trim();

  return (
    <div className="space-y-1">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd
        className={
          clean
            ? "text-sm font-medium text-foreground"
            : "text-sm text-muted-foreground/60"
        }
      >
        {clean || "Not set"}
      </dd>
    </div>
  );
}

export function SettingsOverview({
  data,
  togglingModule,
  onEditSection,
  onToggleModule,
}: SettingsOverviewProps) {
  const optionalModules = OPTIONAL_MODULES_LIST.filter((sec) =>
    isModuleAllowedForType(data.schoolType, sec.key),
  );

  return (
    <div className="max-w-4xl space-y-5">
      {/* Branding & Announcement */}
      <Card className="border-border bg-surface shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold text-foreground">
              Branding &amp; Announcement
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Institution name, logo, and top homepage announcement bar
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEditSection("branding")}
          >
            Edit
          </Button>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <div className="flex items-center gap-3.5 rounded-lg border border-border bg-surface-muted/30 p-3">
            {data.logoUrl ? (
              <Image
                src={data.logoUrl}
                alt={data.name}
                className="size-12 shrink-0 rounded-xl border border-border bg-background object-contain p-1"
                width={48}
                height={48}
              />
            ) : (
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-primary-from to-primary-to text-sm font-bold text-primary-foreground">
                {(data.name.trim()[0] || "S").toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {data.name.trim() || "School Name Not Set"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {data.logoUrl
                  ? "Logo displayed on your public site, admin header, and browser tab"
                  : "No logo uploaded yet — showing initial badge"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted/40 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Announcement Bar
              </p>
              <p className="mt-0.5 text-sm font-medium text-foreground">
                {data.announcementText.trim() || "Hidden on public website"}
              </p>
            </div>
            <StatusBadge
              variant={data.announcementText.trim() ? "published" : "draft"}
              label={data.announcementText.trim() ? "Visible" : "Hidden"}
            />
          </div>
        </CardContent>
      </Card>

      {/* Contact & Location */}
      <Card className="border-border bg-surface shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold text-foreground">
              Contact &amp; Location
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Helpline numbers, email, campus address, and Google Maps embed
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEditSection("contact")}
          >
            Edit
          </Button>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <dl className="grid gap-5 sm:grid-cols-3">
            <DetailItem label="Phone" value={data.phone} />
            <DetailItem label="WhatsApp" value={data.whatsapp} />
            <DetailItem label="Email" value={data.email} />
          </dl>

          <div className="border-t border-border pt-4">
            <DetailItem label="Address" value={data.address} />
          </div>

          {isSafeGoogleMapPreviewUrl(data.mapEmbedUrl) && (
            <div className="h-44 overflow-hidden rounded-lg border border-border">
              <iframe
                src={data.mapEmbedUrl}
                title="School Map Preview"
                className="size-full border-0"
                loading="lazy"
                sandbox="allow-scripts allow-same-origin"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Campus Timings */}
      <Card className="border-border bg-surface shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold text-foreground">
              Campus Timings
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Seasonal school hours and administrative office timings
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEditSection("timings")}
          >
            Edit
          </Button>
        </CardHeader>

        <CardContent className="pt-5">
          <dl className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-surface-muted/30 p-3">
              <DetailItem label="Summer Timing" value={data.timings.summer} />
            </div>
            <div className="rounded-lg border border-border bg-surface-muted/30 p-3">
              <DetailItem label="Winter Timing" value={data.timings.winter} />
            </div>
            <div className="rounded-lg border border-border bg-surface-muted/30 p-3">
              <DetailItem label="Office Timing" value={data.timings.office} />
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Optional Modules */}
      <Card className="border-border bg-surface shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold text-foreground">
              Optional Modules
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Disabled modules are hidden from your public website and sidebar
              immediately.
            </CardDescription>
          </div>
          <Badge variant="secondary" className="rounded-full text-[11px]">
            {INSTITUTION_CAPABILITIES[data.schoolType].label}
          </Badge>
        </CardHeader>

        <CardContent className="grid gap-3 pt-5 sm:grid-cols-2">
          {optionalModules.map((sec) => {
            const isEnabled = Boolean(data.enabledModules[sec.key]);
            return (
              <div
                key={sec.key}
                className="flex items-start justify-between gap-3 rounded-lg border border-border bg-surface-muted/30 p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-foreground">
                      {sec.title}
                    </p>
                    <StatusBadge
                      variant={isEnabled ? "published" : "draft"}
                      label={isEnabled ? "Enabled" : "Disabled"}
                    />
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {sec.subtitle}
                  </p>
                </div>

                <Switch
                  checked={isEnabled}
                  disabled={togglingModule === sec.key}
                  onCheckedChange={(checked) =>
                    onToggleModule(sec.key, checked)
                  }
                  aria-label={`Toggle ${sec.title}`}
                />
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
