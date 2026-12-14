"use client";

import { useState } from "react";
import { FiGlobe, FiRefreshCw, FiTrash2, FiX } from "react-icons/fi";
import type { SchoolRow } from "./types";
import type { VercelDomainStatus } from "@/lib/vercel-domains";
import { normalizeDomainHost } from "@/lib/url-helpers";
import { Button } from "@/components/ui/button";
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
      setNotice("DNS records are still propagating. Check again in a few minutes.");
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-domain-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-5 text-card-foreground shadow-lg space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-primary/10 p-2 text-primary">
              <FiGlobe className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="custom-domain-modal-title"
                className="text-sm font-bold text-foreground"
              >
                Custom Domain Settings
              </h2>
              <p className="text-xs text-muted-foreground">{school.name}</p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close modal"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
          >
            <FiX className="h-4 w-4" />
          </Button>
        </div>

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

        <form onSubmit={handleSave} className="space-y-3">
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
              Enter apex domain (<code>school.in</code>) or subdomain (<code>campus.school.in</code>) without <code>https://</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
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
      </div>
    </div>
  );
}