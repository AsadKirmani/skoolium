"use client";

import { useState } from "react";
import { FiCheckCircle, FiSearch, FiAlertCircle, FiExternalLink } from "react-icons/fi";
import { Input } from "@/components/ui/form-controls";

interface TcVerificationFormProps {
  schoolId: string;
  schoolName: string;
}

interface VerifiedTcRecord {
  tcNumber: string;
  admissionNo: string;
  studentName: string;
  fatherName: string;
  classLastStudied: string;
  issueDate: string;
  fileUrl: string | null;
  isVerified: boolean;
}

export default function TcVerificationForm({
  schoolId,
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
      const params = new URLSearchParams({
        schoolId,
        tcNumber: tcNumber.trim(),
        admissionNo: admissionNo.trim(),
      });

      const res = await fetch(`/api/public/tc-verify?${params.toString()}`);
      const data = await res.json();

      if (res.status === 404) {
        setNotFoundMsg(
          data.error ||
            "No matching Transfer Certificate record was found for these details."
        );
        return;
      }

      if (!res.ok) {
        setError(data.error || "Unable to verify TC right now. Please try again.");
        return;
      }

      setRecord(data.record ?? null);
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
            className="text-xs text-red-700 bg-red-50 border border-red-200 px-4 py-3"
          >
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            required
            label="TC Number"
            value={tcNumber}
            onChange={(e) => setTcNumber(e.target.value)}
            placeholder="e.g. TC/2026/014"
          />

          <Input
            required
            label="Admission Number"
            value={admissionNo}
            onChange={(e) => setAdmissionNo(e.target.value)}
            placeholder="e.g. ADM-1024"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            backgroundColor: "var(--primary, #112b4f)",
            color: "var(--primary-foreground, #ffffff)",
            borderRadius: "var(--radius, 0.375rem)",
          }}
          className="w-full py-2.5 px-5 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
        >
          <FiSearch className="w-4 h-4" />
          <span>{loading ? "Verifying Record..." : "Verify Transfer Certificate"}</span>
        </button>
      </form>

      {notFoundMsg && (
        <div
          style={{ borderRadius: "var(--radius, 0.375rem)" }}
          className="border border-amber-200 bg-amber-50/80 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900"
        >
          <FiAlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p>{notFoundMsg}</p>
        </div>
      )}

      {record && (
        <div
          style={{ borderRadius: "var(--radius, 0.375rem)" }}
          className="border border-emerald-200 bg-emerald-50/50 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-emerald-200/80 pb-3">
            <div className="flex items-center gap-2">
              <FiCheckCircle className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {record.isVerified ? "Verified Transfer Certificate" : "TC Record Found"}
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

          <dl className="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div>
              <dt className="text-slate-500 text-xs">Student Name</dt>
              <dd className="font-semibold text-slate-900">{record.studentName}</dd>
            </div>
            <div>
              <dt className="text-slate-500 text-xs">Father&apos;s Name</dt>
              <dd className="font-semibold text-slate-900">{record.fatherName}</dd>
            </div>
            <div>
              <dt className="text-slate-500 text-xs">Admission Number</dt>
              <dd className="font-semibold text-slate-900">{record.admissionNo}</dd>
            </div>
            <div>
              <dt className="text-slate-500 text-xs">Class Last Studied</dt>
              <dd className="font-semibold text-slate-900">{record.classLastStudied}</dd>
            </div>
            <div>
              <dt className="text-slate-500 text-xs">Issue Date</dt>
              <dd className="font-semibold text-slate-900">{record.issueDate}</dd>
            </div>
          </dl>

          {record.fileUrl && (
            <div className="pt-1">
              <a
                href={record.fileUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  backgroundColor: "var(--primary, #112b4f)",
                  color: "var(--primary-foreground, #ffffff)",
                  borderRadius: "var(--radius, 0.375rem)",
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold hover:opacity-90 transition"
              >
                <span>Download / View TC Document</span>
                <FiExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}