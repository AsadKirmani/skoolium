"use client";

import { useState } from "react";
import { FiExternalLink, FiGlobe, FiPower, FiDatabase } from "react-icons/fi";
import type { SchoolRow } from "./types";
import { buildLiveSiteUrl } from "@/lib/url-helpers";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface SchoolsTableProps {
  schools: SchoolRow[];
  loading: boolean;
  togglingId: string | null;
  onToggleActive: (school: SchoolRow) => Promise<void>;
  onManageDomain: (school: SchoolRow) => void;
  onManageDatabase: (school: SchoolRow) => void;
}

export function SchoolsTable({
  schools,
  loading,
  togglingId,
  onToggleActive,
  onManageDomain,
  onManageDatabase,
}: SchoolsTableProps) {
  const [suspendTarget, setSuspendTarget] = useState<SchoolRow | null>(null);

  return (
    <>
      <Card className="overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="px-4">School</TableHead>
              <TableHead className="px-4">Type</TableHead>
              <TableHead className="px-4">Live URL</TableHead>
              <TableHead className="px-4">Status</TableHead>
              <TableHead className="px-4 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              [1, 2, 3].map((row) => (
                <TableRow key={row}>
                  <TableCell className="px-4 py-3">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="mt-1.5 h-3 w-20" />
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <Skeleton className="h-5 w-14" />
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <Skeleton className="h-4 w-44" />
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <Skeleton className="h-5 w-16" />
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <Skeleton className="ml-auto h-8 w-36" />
                  </TableCell>
                </TableRow>
              ))
            ) : schools.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No institutions onboarded yet. Click &ldquo;Onboard New
                  School&rdquo; to create your first tenant.
                </TableCell>
              </TableRow>
            ) : (
              schools.map((school) => {
                const live = buildLiveSiteUrl({
                  slug: school.slug,
                  customDomain: school.customDomain,
                });
                const isToggling = togglingId === school.id;

                return (
                  <TableRow key={school.id}>
                    <TableCell className="px-4">
                      <div className="font-semibold text-foreground">
                        {school.name}
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        /{school.slug} · {school.tenantKey}
                      </div>
                    </TableCell>
                    <TableCell className="px-4">
                      <Badge variant="secondary" className="uppercase">
                        {school.schoolType}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4">
                      <a
                        href={live?.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-xs text-primary hover:underline"
                      >
                        <span>{live?.label}</span>
                        <FiExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </TableCell>
                    <TableCell className="px-4">
                      {!school.isActive ||
                      school.provisioningStatus === "suspended" ? (
                        <Badge variant="destructive">Suspended</Badge>
                      ) : school.provisioningStatus === "pending" ? (
                        <Badge
                          variant="outline"
                          className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                        >
                          Pending DB
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        >
                          Active
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="px-4 text-right">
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
                          onClick={() => onManageDatabase(school)}
                          className="h-8 gap-1.5 text-xs"
                        >
                          <FiDatabase className="h-3.5 w-3.5" />
                          <span>
                            {school.provisioningStatus === "pending"
                              ? "Attach DB"
                              : "Database"}
                          </span>
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isToggling}
                          onClick={() => {
                            if (school.isActive) {
                              setSuspendTarget(school);
                            } else {
                              void onToggleActive(school);
                            }
                          }}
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
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <AlertDialog
        open={Boolean(suspendTarget)}
        onOpenChange={(open) => !open && setSuspendTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Suspend {suspendTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Suspending this institution will immediately disable its public
              website and block school admin logins until reactivated.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (suspendTarget) {
                  void onToggleActive(suspendTarget);
                  setSuspendTarget(null);
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Suspend School
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
