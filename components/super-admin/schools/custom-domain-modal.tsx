"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FiGlobe, FiRefreshCw, FiTrash2 } from "react-icons/fi";
import type { SchoolRow } from "./types";
import type { VercelDomainStatus } from "@/lib/vercel-domains";
import { normalizeDomainHost } from "@/lib/url-helpers";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormInput } from "@/components/admin/shared";
import { DomainInstructionsCard } from "./domain-instructions-card";

interface CustomDomainModalProps {
  school: SchoolRow;
  onClose: () => void;
  onSaveDomain: (
    schoolId: string,
    customDomain: string | null,
  ) => Promise<{
    ok: boolean;
    error?: string;
    school?: SchoolRow;
    domainStatus?: VercelDomainStatus | null;
  }>;
  onVerifyDomain: (schoolId: string) => Promise<{
    ok: boolean;
    error?: string;
    domainStatus?: VercelDomainStatus | null;
  }>;
}

const customDomainSchema = z.object({
  domainInput: z
    .string()
    .trim()
    .min(1, "Enter a custom domain (e.g. stxaviers.in)")
    .refine(
      (val) => Boolean(normalizeDomainHost(val)),
      "Enter a valid custom domain without https:// (e.g. stxaviers.in)",
    ),
});

type CustomDomainValues = z.infer<typeof customDomainSchema>;

export function CustomDomainModal({
  school,
  onClose,
  onSaveDomain,
  onVerifyDomain,
}: CustomDomainModalProps) {
  const [activeDomain, setActiveDomain] = useState<string | null>(
    school.customDomain,
  );
  const [domainStatus, setDomainStatus] = useState<VercelDomainStatus | null>(
    null,
  );
  const [verifying, setVerifying] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<CustomDomainValues>({
    resolver: zodResolver(customDomainSchema),
    mode: "onTouched",
    defaultValues: {
      domainInput: school.customDomain ?? "",
    },
  });

  const busy = isSubmitting || verifying || removing;

  async function onSubmit(values: CustomDomainValues) {
    if (verifying || removing) return;

    const normalized = normalizeDomainHost(values.domainInput);
    if (!normalized) return;

    setServerError(null);
    setNotice(null);

    const res = await onSaveDomain(school.id, normalized);

    if (!res.ok) {
      setServerError(res.error || "Failed to save custom domain");
      return;
    }

    setActiveDomain(normalized);
    reset({ domainInput: normalized });
    setDomainStatus(res.domainStatus ?? null);
    setNotice("Domain synced with Vercel.");
  }

  async function handleVerify() {
    if (busy || !activeDomain) return;

    setVerifying(true);
    setServerError(null);
    setNotice(null);

    const res = await onVerifyDomain(school.id);
    setVerifying(false);

    if (!res.ok) {
      setServerError(res.error || "DNS verification check failed");
      return;
    }

    setDomainStatus(res.domainStatus ?? null);
    if (res.domainStatus?.ready) {
      setNotice("DNS verified and SSL certificate is active!");
    } else {
      setNotice(
        "DNS records are still propagating. Check again in a few minutes.",
      );
    }
  }

  async function handleRemove() {
    if (busy || !activeDomain) return;

    setRemoving(true);
    setServerError(null);
    setNotice(null);

    const res = await onSaveDomain(school.id, null);
    setRemoving(false);

    if (!res.ok) {
      setServerError(res.error || "Failed to remove custom domain");
      return;
    }

    setActiveDomain(null);
    reset({ domainInput: "" });
    setDomainStatus(null);
    setNotice("Custom domain removed from database and Vercel.");
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <FiGlobe className="h-4 w-4 text-primary" />
            <span>Custom Domain Settings</span>
          </DialogTitle>
          <DialogDescription>{school.name}</DialogDescription>
        </DialogHeader>

        {serverError && (
          <p
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {serverError}
          </p>
        )}

        {notice && (
          <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
            {notice}
          </p>
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          <FormInput
            control={control}
            name="domainInput"
            label="Domain Name"
            placeholder="e.g. stxavierslucknow.in"
            hint="Enter apex domain (school.in) or subdomain (campus.school.in) without https://"
            className="font-mono"
            required
            disabled={busy}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {activeDomain && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={handleVerify}
                    className="gap-1.5"
                  >
                    <FiRefreshCw
                      className={`h-3.5 w-3.5 ${verifying ? "animate-spin" : ""}`}
                    />
                    <span>{verifying ? "Checking..." : "Verify DNS"}</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={handleRemove}
                    className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    <span>{removing ? "Removing..." : "Remove"}</span>
                  </Button>
                </>
              )}
            </div>

            <Button type="submit" size="sm" disabled={busy}>
              {isSubmitting ? "Syncing..." : "Save & Sync Vercel"}
            </Button>
          </div>
        </form>

        {domainStatus && <DomainInstructionsCard status={domainStatus} />}
      </DialogContent>
    </Dialog>
  );
}
