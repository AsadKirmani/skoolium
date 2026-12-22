"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AboutFormState, AboutSection } from "./types";
import Image from "next/image";

interface AboutOverviewProps {
  about: AboutFormState;
  onEditSection: (section: AboutSection) => void;
}

function TextBlock({ label, value }: { label: string; value: string }) {
  const clean = value.trim();

  return (
    <div className="space-y-1.5">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd
        className={
          clean
            ? "whitespace-pre-wrap text-sm leading-relaxed text-foreground"
            : "text-sm text-muted-foreground/60"
        }
      >
        {clean || "Not added yet"}
      </dd>
    </div>
  );
}

export function AboutOverview({ about, onEditSection }: AboutOverviewProps) {
  const initials = about.principalName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="max-w-4xl space-y-5">
      {/* Institution Overview */}
      <Card className="border-border bg-surface shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold text-foreground">
              Institution Overview
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Founding story, vision, and mission displayed on your public About
              page
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEditSection("overview")}
          >
            Edit
          </Button>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <TextBlock label="About / History" value={about.history} />

          <dl className="grid gap-5 border-t border-border pt-4 sm:grid-cols-2">
            <TextBlock label="Our Vision" value={about.vision} />
            <TextBlock label="Our Mission" value={about.mission} />
          </dl>
        </CardContent>
      </Card>

      {/* Principal / Director's Message */}
      <Card className="border-border bg-surface shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-0.5">
            <CardTitle className="text-sm font-semibold text-foreground">
              Principal / Director&apos;s Message
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Leadership profile, portrait, and welcome message for families
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onEditSection("principal")}
          >
            Edit
          </Button>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <div className="flex items-center gap-4">
            {about.principalPhotoUrl ? (
              <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-muted">
                <Image
                  src={about.principalPhotoUrl}
                  alt={about.principalName || "Principal"}
                  fill
                  sizes="64px"
                  className="object-cover object-top"
                />
              </div>
            ) : (
              <div className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary text-sm font-semibold text-primary">
                {initials || "—"}
              </div>
            )}

            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                {about.principalName.trim() || "Name not set"}
              </p>
              <p className="text-xs text-muted-foreground">
                {about.principalTitle.trim() || "Principal"}
              </p>
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <TextBlock label="Message" value={about.principalMessage} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
