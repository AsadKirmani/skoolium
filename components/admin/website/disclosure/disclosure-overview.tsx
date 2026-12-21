"use client";

import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatusBadge } from "@/components/admin/shared";
import type { DisclosureInfoState, DisclosureSection } from "./types";

interface DisclosureOverviewProps {
  info: DisclosureInfoState;
  onEditSection: (section: DisclosureSection) => void;
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  const hasValue =
    value !== undefined && value !== null && String(value).trim() !== "";

  return (
    <div className="space-y-1">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd
        className={
          hasValue
            ? "text-sm font-medium text-foreground"
            : "text-sm text-muted-foreground/60"
        }
      >
        {hasValue ? value : "Not set"}
      </dd>
    </div>
  );
}

function StatTile({
  label,
  value,
}: {
  label: string;
  value?: number | null;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface-muted/50 px-3.5 py-3">
      <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-foreground tabular-nums">
        {typeof value === "number" ? value : "—"}
      </p>
    </div>
  );
}

export function DisclosureOverview({
  info,
  onEditSection,
}: DisclosureOverviewProps) {
  const general = info.general ?? {};
  const staff = info.staff ?? {};
  const infra = info.infrastructure ?? {};

  return (
    <div className="space-y-5">
      {/* Section A: General Information */}
      <Card className="border-border bg-surface shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold text-foreground">
              A. General Information
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Board affiliation identifiers and Principal details
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEditSection("general")}
          >
            Edit
          </Button>
        </CardHeader>
        <CardContent className="pt-5">
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <DetailItem label="Affiliation No." value={general.affiliationNo} />
            <DetailItem label="School Code" value={general.schoolCode} />
            <DetailItem label="Principal Name" value={general.principalName} />
            <DetailItem
              label="Qualification"
              value={general.principalQualification}
            />
          </dl>
        </CardContent>
      </Card>

      {/* Section D: Teaching Staff */}
      <Card className="border-border bg-surface shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold text-foreground">
              D. Staff (Teaching)
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Faculty strength, ratios, and student support staff
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEditSection("staff")}
          >
            Edit
          </Button>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Total Teachers" value={staff.totalTeachers} />
            <StatTile label="PGT" value={staff.pgt} />
            <StatTile label="TGT" value={staff.tgt} />
            <StatTile label="PRT" value={staff.prt} />
          </div>

          <dl className="grid gap-5 border-t border-border pt-4 sm:grid-cols-3">
            <DetailItem
              label="Teacher-Section Ratio"
              value={staff.teacherSectionRatio}
            />
            <DetailItem
              label="Special Educator"
              value={staff.specialEducator}
            />
            <DetailItem
              label="Counsellor & Wellness"
              value={staff.counsellor}
            />
          </dl>
        </CardContent>
      </Card>

      {/* Section E: School Infrastructure */}
      <Card className="border-border bg-surface shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold text-foreground">
              E. School Infrastructure
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Campus dimensions, classrooms, laboratories, and compliance video
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEditSection("infrastructure")}
          >
            Edit
          </Button>
        </CardHeader>
        <CardContent className="pt-5">
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem
              label="Total Campus Area"
              value={
                infra.campusAreaSqMtr ? `${infra.campusAreaSqMtr} sq mtr` : null
              }
            />
            <DetailItem
              label="Classrooms (No. & Size)"
              value={infra.classroomsCount}
            />
            <DetailItem
              label="Labs (incl. Computer Lab)"
              value={infra.labsCount}
            />
            <DetailItem label="Girls Toilets" value={infra.girlsToilets} />
            <DetailItem label="Boys Toilets" value={infra.boysToilets} />
            <div className="space-y-1">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Internet Facility
              </dt>
              <dd className="pt-0.5">
                <StatusBadge
                  variant={infra.internetFacility ? "published" : "draft"}
                  label={infra.internetFacility ? "Available" : "Not Available"}
                />
              </dd>
            </div>
            <div className="space-y-1 sm:col-span-2 lg:col-span-3">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Inspection Video
              </dt>
              <dd className="text-sm">
                {infra.inspectionVideoUrl ? (
                  <a
                    href={infra.inspectionVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    <span>{infra.inspectionVideoUrl}</span>
                    <ExternalLink className="size-3.5" />
                  </a>
                ) : (
                  <span className="text-muted-foreground/60">Not set</span>
                )}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}