"use client";

import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export function CustomDomainModal({
  school,
  onClose,
  onSaveDomain,
  onVerifyDomain,
}: CustomDomainModalProps) {
  const [domainInput, setDomainInput] = useState(school.customDomain ?? "");
  const [activeDomain, setActiveDomain] = useState<string | null>(
    school.customDomain,
  );
  const [domainStatus, setDomainStatus] = useState<VercelDomainStatus | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const busy = saving || verifying || removing;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;

    const normalized = normalizeDomainHost(domainInput);
    if (!normalized) {
      setError("Enter a valid custom domain (e.g. stxaviers.in)");
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);

    const res = await onSaveDomain(school.id, normalized);
    setSaving(false);

    if (!res.ok) {
      setError(res.error || "Failed to save custom domain");
      return;
    }

    setActiveDomain(normalized);
    setDomainInput(normalized);
    setDomainStatus(res.domainStatus ?? null);
    setNotice("Domain synced with Vercel.");
  }

  async function handleVerify() {
    if (busy || !activeDomain) return;

    setVerifying(true);
    setError(null);
    setNotice(null);

    const res = await onVerifyDomain(school.id);
    setVerifying(false);

    if (!res.ok) {
      setError(res.error || "DNS verification check failed");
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
    setError(null);
    setNotice(null);

    const res = await onSaveDomain(school.id, null);
    setRemoving(false);

    if (!res.ok) {
      setError(res.error || "Failed to remove custom domain");
      return;
    }

    setActiveDomain(null);
    setDomainInput("");
    setDomainStatus(null);
    setNotice("Custom domain removed from database and Vercel.");
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <FiGlobe className="h-4 w-4 text-primary" />
            <span>Custom Domain Settings</span>
          </DialogTitle>
          <DialogDescription>{school.name}</DialogDescription>
        </DialogHeader>

        {error && (
          <p
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {error}
          </p>
        )}

        {notice && (
          <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
            {notice}
          </p>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="school-custom-domain">Domain Name</Label>
            <Input
              id="school-custom-domain"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="e.g. stxavierslucknow.in"
              className="font-mono"
              disabled={busy}
            />
            <p className="text-[11px] text-muted-foreground">
              Enter apex domain (<code>school.in</code>) or subdomain (
              <code>campus.school.in</code>) without <code>https://</code>.
            </p>
          </div>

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
              {saving ? "Syncing..." : "Save & Sync Vercel"}
            </Button>
          </div>
        </form>

        {domainStatus && <DomainInstructionsCard status={domainStatus} />}
      </DialogContent>
    </Dialog>
  );
}
