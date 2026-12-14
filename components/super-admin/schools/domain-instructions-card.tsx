"use client";

import { useState } from "react";
import { FiCheck, FiCheckCircle, FiAlertCircle, FiCopy } from "react-icons/fi";
import type { VercelDomainStatus } from "@/lib/vercel-domains";

interface DomainInstructionsCardProps {
  status: VercelDomainStatus;
}

export function DomainInstructionsCard({ status }: DomainInstructionsCardProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function handleCopy(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-4 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono font-semibold text-foreground">
          {status.domain}
        </span>

        {status.ready ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <FiCheckCircle className="h-3.5 w-3.5" />
            Live &amp; SSL Active
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            <FiAlertCircle className="h-3.5 w-3.5" />
            {status.misconfigured ? "DNS Configuration Pending" : "Verification Pending"}
          </span>
        )}
      </div>

      {!status.ready && (
        <p className="text-muted-foreground">
          Ask the school&apos;s domain registrar (Cloudflare / GoDaddy / Namecheap) to add the following DNS record(s), then click <strong>Verify DNS</strong>:
        </p>
      )}

      <div className="overflow-x-auto rounded-md border border-border bg-card">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-muted/50 text-[11px] uppercase text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-semibold">Type</th>
              <th className="px-3 py-2 font-semibold">Name / Host</th>
              <th className="px-3 py-2 font-semibold">Value / Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono">
            <tr>
              <td className="px-3 py-2 font-semibold text-foreground">
                {status.recommendedDns.type}
              </td>
              <td className="px-3 py-2 text-foreground">
                <button
                  type="button"
                  onClick={() => handleCopy("dns-name", status.recommendedDns.name)}
                  className="inline-flex items-center gap-1.5 hover:text-primary cursor-pointer"
                  title="Copy Name"
                >
                  <span>{status.recommendedDns.name}</span>
                  {copiedKey === "dns-name" ? (
                    <FiCheck className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <FiCopy className="h-3 w-3 text-muted-foreground" />
                  )}
                </button>
              </td>
              <td className="px-3 py-2 text-foreground">
                <button
                  type="button"
                  onClick={() => handleCopy("dns-val", status.recommendedDns.value)}
                  className="inline-flex items-center gap-1.5 hover:text-primary cursor-pointer"
                  title="Copy Value"
                >
                  <span>{status.recommendedDns.value}</span>
                  {copiedKey === "dns-val" ? (
                    <FiCheck className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <FiCopy className="h-3 w-3 text-muted-foreground" />
                  )}
                </button>
              </td>
            </tr>

            {status.txtChallenge && (
              <tr>
                <td className="px-3 py-2 font-semibold text-foreground">
                  TXT
                </td>
                <td className="px-3 py-2 text-foreground">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy("txt-name", status.txtChallenge!.domain)
                    }
                    className="inline-flex items-center gap-1.5 hover:text-primary cursor-pointer"
                    title="Copy TXT Host"
                  >
                    <span>{status.txtChallenge.domain}</span>
                    {copiedKey === "txt-name" ? (
                      <FiCheck className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <FiCopy className="h-3 w-3 text-muted-foreground" />
                    )}
                  </button>
                </td>
                <td className="px-3 py-2 text-foreground">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy("txt-val", status.txtChallenge!.value)
                    }
                    className="inline-flex items-center gap-1.5 hover:text-primary cursor-pointer break-all text-left"
                    title="Copy TXT Value"
                  >
                    <span>{status.txtChallenge.value}</span>
                    {copiedKey === "txt-val" ? (
                      <FiCheck className="h-3 w-3 shrink-0 text-emerald-600" />
                    ) : (
                      <FiCopy className="h-3 w-3 shrink-0 text-muted-foreground" />
                    )}
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}