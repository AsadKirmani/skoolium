"use client";

import { useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiSearch } from "react-icons/fi";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface TcVerificationFormProps {
  schoolName: string;
}

interface VerifiedTcRecord {
  tcNumber: string;
  studentName: string;
  classLastStudied: string;
  issueDate: string;
  isVerified: boolean;
}

export default function TcVerificationForm({
  schoolName,
}: TcVerificationFormProps) {
  const [tcNumber, setTcNumber] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notFoundMsg, setNotFoundMsg] = useState("");
  const [record, setRecord] = useState<VerifiedTcRecord | null>(null);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setNotFoundMsg("");
    setRecord(null);

    try {
      const res = await fetch("/api/public/tc-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tcNumber: tcNumber.trim(),
          admissionNo: admissionNo.trim(),
        }),
      });
      const data = await res.json().catch(() => null);

      if (res.status === 404) {
        setNotFoundMsg(
          data?.error ||
            "No matching Transfer Certificate record was found for these details.",
        );
        return;
      }

      if (!res.ok) {
        setError(
          data?.error || "Unable to verify TC right now. Please try again.",
        );
        return;
      }

      setRecord(data?.record ?? null);
    } catch {
      setError("Network error while checking TC record.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleVerify} className="space-y-4">
        {error && (
          <div
            style={{ borderRadius: "var(--radius, 0.375rem)" }}
            className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
          >
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="tc-verify-number">
              TC Number <span className="text-red-600">*</span>
            </Label>
            <Input
              id="tc-verify-number"
              required
              value={tcNumber}
              onChange={(e) => setTcNumber(e.target.value)}
              placeholder="e.g. TC/2026/014"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tc-verify-admission">
              Admission Number <span className="text-red-600">*</span>
            </Label>
            <Input
              id="tc-verify-admission"
              required
              value={admissionNo}
              onChange={(e) => setAdmissionNo(e.target.value)}
              placeholder="e.g. ADM-1024"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            backgroundColor: "var(--primary, #112b4f)",
            color: "var(--primary-foreground, #ffffff)",
            borderRadius: "var(--radius, 0.375rem)",
          }}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold transition hover:opacity-90 disabled:opacity-50"
        >
          <FiSearch className="h-4 w-4" />
          <span>
            {loading ? "Verifying Record..." : "Verify Transfer Certificate"}
          </span>
        </button>
      </form>

      {notFoundMsg && (
        <div
          style={{ borderRadius: "var(--radius, 0.375rem)" }}
          className="flex items-start gap-3 border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 sm:text-sm"
        >
          <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>{notFoundMsg}</p>
        </div>
      )}

      {record && (
        <div
          style={{ borderRadius: "var(--radius, 0.375rem)" }}
          className="space-y-4 border border-emerald-200 bg-emerald-50/50 p-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-emerald-200/80 pb-3">
            <div className="flex items-center gap-2">
              <FiCheckCircle className="h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {record.isVerified
                    ? "Verified Transfer Certificate"
                    : "TC Record Found"}
                </p>
                <p className="text-xs text-slate-500">Issued by {schoolName}</p>
              </div>
            </div>
            <span
              style={{
                backgroundColor: "var(--accent, #92400e)",
                color: "var(--accent-foreground, #ffffff)",
                borderRadius: "var(--radius, 0.375rem)",
              }}
              className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
            >
              {record.tcNumber}
            </span>
          </div>

          <dl className="grid gap-3 text-xs sm:grid-cols-2 sm:text-sm">
            <div>
              <dt className="text-xs text-slate-500">Student Name</dt>
              <dd className="font-semibold text-slate-900">
                {record.studentName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Class Last Studied</dt>
              <dd className="font-semibold text-slate-900">
                {record.classLastStudied}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Issue Date</dt>
              <dd className="font-semibold text-slate-900">
                {record.issueDate}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}