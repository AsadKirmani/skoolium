"use client";

import { useState } from "react";
import { FiPlus, FiX } from "react-icons/fi";
import type { DomainSyncResult, SchoolRow } from "./types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OnboardSchoolForm } from "./onboard-school-form";
import { SchoolsTable } from "./schools-table";
import { CustomDomainModal } from "./custom-domain-modal";
import { TenantDbModal } from "./tenant-db-modal";
import { DomainInstructionsCard } from "./domain-instructions-card";
import { useSchools } from "./use-schools";

export default function SchoolsManager() {
  const {
    schools,
    loading,
    error,
    clearError,
    togglingId,
    onboardSchool,
    toggleSchoolActive,
    updateSchoolDomain,
    verifySchoolDomain,
    updateSchoolDatabase,
  } = useSchools();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [domainSchool, setDomainSchool] = useState<SchoolRow | null>(null);
  const [dbSchool, setDbSchool] = useState<SchoolRow | null>(null);
  const [provisioningWarning, setProvisioningWarning] = useState<string | null>(
    null,
  );
  const [onboardDomainSync, setOnboardDomainSync] =
    useState<DomainSyncResult | null>(null);

  function toggleOnboardingForm() {
    setDialogOpen((prev) => !prev);
    clearError();
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button
          type="button"
          size="sm"
          onClick={toggleOnboardingForm}
          className="gap-1.5"
        >
          <FiPlus className="h-3.5 w-3.5" />
          <span>Onboard New School</span>
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          {error}
        </div>
      )}

      {provisioningWarning && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-400"
        >
          <span>{provisioningWarning}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setProvisioningWarning(null)}
            aria-label="Dismiss provisioning warning"
            className="h-5 w-5 shrink-0 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400"
          >
            <FiX className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {onboardDomainSync && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm">
              School onboarded! Custom Domain Vercel Sync Status
            </CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setOnboardDomainSync(null)}
              aria-label="Dismiss DNS instructions"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
            >
              <FiX className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            {onboardDomainSync.synced ? (
              <DomainInstructionsCard status={onboardDomainSync.status} />
            ) : (
              <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                {onboardDomainSync.error}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <OnboardSchoolForm
        onSubmit={onboardSchool}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={(domainSync, warning) => {
          setProvisioningWarning(warning ?? null);
          if (domainSync) {
            setOnboardDomainSync(domainSync);
          }
        }}
      />

      <SchoolsTable
        schools={schools}
        loading={loading}
        togglingId={togglingId}
        onToggleActive={toggleSchoolActive}
        onManageDomain={(school) => setDomainSchool(school)}
        onManageDatabase={(school) => setDbSchool(school)}
      />

      {domainSchool && (
        <CustomDomainModal
          school={domainSchool}
          onClose={() => setDomainSchool(null)}
          onSaveDomain={updateSchoolDomain}
          onVerifyDomain={verifySchoolDomain}
        />
      )}

      {dbSchool && (
        <TenantDbModal
          school={dbSchool}
          onClose={() => setDbSchool(null)}
          onSaveDatabase={updateSchoolDatabase}
        />
      )}
    </div>
  );
}
