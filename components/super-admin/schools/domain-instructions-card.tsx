"use client";

import { useState } from "react";
import { FiCheck, FiCheckCircle, FiAlertCircle, FiCopy } from "react-icons/fi";
import type { VercelDomainStatus } from "@/lib/vercel-domains";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DomainInstructionsCardProps {
  status: VercelDomainStatus;
}

export function DomainInstructionsCard({
  status,
}: DomainInstructionsCardProps) {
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
          <Badge
            variant="outline"
            className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          >
            <FiCheckCircle className="h-3 w-3" />
            <span>Live &amp; SSL Active</span>
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
          >
            <FiAlertCircle className="h-3 w-3" />
            <span>
              {status.misconfigured
                ? "DNS Configuration Pending"
                : "Verification Pending"}
            </span>
          </Badge>
        )}
      </div>

      {!status.ready && (
        <p className="text-muted-foreground">
          Ask the school&apos;s domain registrar (Cloudflare / GoDaddy /
          Namecheap) to add the following DNS record(s), then click{" "}
          <strong>Verify DNS</strong>:
        </p>
      )}

      <div className="overflow-hidden rounded-md border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="h-8 px-3 text-[11px]">Type</TableHead>
              <TableHead className="h-8 px-3 text-[11px]">
                Name / Host
              </TableHead>
              <TableHead className="h-8 px-3 text-[11px]">
                Value / Target
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="font-mono text-xs">
            <TableRow>
              <TableCell className="px-3 py-2 font-semibold">
                {status.recommendedDns.type}
              </TableCell>
              <TableCell className="px-3 py-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    handleCopy("dns-name", status.recommendedDns.name)
                  }
                  className="h-6 gap-1.5 px-1.5 font-mono text-xs"
                  title="Copy Name"
                >
                  <span>{status.recommendedDns.name}</span>
                  {copiedKey === "dns-name" ? (
                    <FiCheck className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <FiCopy className="h-3 w-3 text-muted-foreground" />
                  )}
                </Button>
              </TableCell>
              <TableCell className="px-3 py-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    handleCopy("dns-val", status.recommendedDns.value)
                  }
                  className="h-6 gap-1.5 px-1.5 font-mono text-xs"
                  title="Copy Value"
                >
                  <span>{status.recommendedDns.value}</span>
                  {copiedKey === "dns-val" ? (
                    <FiCheck className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <FiCopy className="h-3 w-3 text-muted-foreground" />
                  )}
                </Button>
              </TableCell>
            </TableRow>

            {status.txtChallenge && (
              <TableRow>
                <TableCell className="px-3 py-2 font-semibold">TXT</TableCell>
                <TableCell className="px-3 py-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      handleCopy("txt-name", status.txtChallenge!.domain)
                    }
                    className="h-6 gap-1.5 px-1.5 font-mono text-xs"
                    title="Copy TXT Host"
                  >
                    <span>{status.txtChallenge.domain}</span>
                    {copiedKey === "txt-name" ? (
                      <FiCheck className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <FiCopy className="h-3 w-3 text-muted-foreground" />
                    )}
                  </Button>
                </TableCell>
                <TableCell className="px-3 py-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      handleCopy("txt-val", status.txtChallenge!.value)
                    }
                    className="h-auto gap-1.5 px-1.5 py-1 text-left font-mono text-xs break-all whitespace-normal"
                    title="Copy TXT Value"
                  >
                    <span>{status.txtChallenge.value}</span>
                    {copiedKey === "txt-val" ? (
                      <FiCheck className="h-3 w-3 shrink-0 text-emerald-600" />
                    ) : (
                      <FiCopy className="h-3 w-3 shrink-0 text-muted-foreground" />
                    )}
                  </Button>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
