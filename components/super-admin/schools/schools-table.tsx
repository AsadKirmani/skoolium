"use client";

import { FiExternalLink, FiGlobe, FiPower } from "react-icons/fi";
import type { SchoolRow } from "./types";
import { buildLiveSiteUrl } from "@/lib/url-helpers";
import { Button } from "@/components/ui/button";

interface SchoolsTableProps {
  schools: SchoolRow[];
  loading: boolean;
  togglingId: string | null;
  onToggleActive: (school: SchoolRow) => Promise<void>;
  onManageDomain: (school: SchoolRow) => void;
}

export function SchoolsTable({
  schools,
  loading,
  togglingId,
  onToggleActive,
  onManageDomain,
}: SchoolsTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-semibold">School</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Live URL</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  Loading schools...
                </td>
              </tr>
            ) : schools.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No institutions onboarded yet. Click &ldquo;Onboard New
                  School&rdquo; to create your first tenant.
                </td>
              </tr>
            ) : (
              schools.map((school) => {
                const live = buildLiveSiteUrl({
                  slug: school.slug,
                  customDomain: school.customDomain,
                });
                const isToggling = togglingId === school.id;

                return (
                  <tr
                    key={school.id}
                    className="transition-colors hover:bg-muted/40"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-foreground">
                        {school.name}
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        /{school.slug}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground">
                        {school.schoolType}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={live?.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-xs text-primary hover:underline"
                      >
                        <span>{live?.label}</span>
                        <FiExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          school.isActive
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        {school.isActive ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onManageDomain(school)}
                          className="h-8 gap-1.5 text-xs"
                        >
                          <FiGlobe className="h-3.5 w-3.5" />
                          <span>
                            {school.customDomain ? "Domain" : "Add Domain"}
                          </span>
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isToggling}
                          onClick={() => onToggleActive(school)}
                          className="h-8 gap-1.5 text-xs"
                        >
                          <FiPower className="h-3.5 w-3.5" />
                          <span>
                            {isToggling
                              ? "Updating..."
                              : school.isActive
                                ? "Suspend"
                                : "Activate"}
                          </span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}