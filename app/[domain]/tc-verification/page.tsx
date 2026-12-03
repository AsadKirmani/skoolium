import { Suspense } from "react";
import { requireTenantPage } from "@/lib/tenant";
import TcVerificationForm from "@/components/public/tc-verification-form";

interface PageProps {
  params: Promise<{ domain: string }>;
}

async function TcVerificationContent({ params }: PageProps) {
  const { domain } = await params;
  const school = await requireTenantPage(domain, "tcVerification");

  return (
    <section className="py-14 max-w-2xl mx-auto px-4 space-y-6">
      <div>
        <span
          style={{ color: "var(--accent)" }}
          className="text-xs font-bold uppercase tracking-[0.2em]"
        >
          Official Records
        </span>
        <h1
          style={{
            color: "var(--primary)",
            fontFamily: "var(--font-heading), serif",
          }}
          className="text-3xl sm:text-4xl font-bold mt-1"
        >
          Transfer Certificate Verification
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          Verify a Transfer Certificate (TC) issued by{" "}
          <strong className="text-slate-900">{school.name}</strong> using the TC
          number and admission number.
        </p>
      </div>

      <div
        style={{ borderRadius: "var(--radius)" }}
        className="bg-white border border-slate-200 p-6 shadow-2xs"
      >
        <TcVerificationForm schoolId={school.id} schoolName={school.name} />
      </div>
    </section>
  );
}

export default function TcVerificationPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500">
          Loading TC verification...
        </div>
      }
    >
      <TcVerificationContent params={params} />
    </Suspense>
  );
}