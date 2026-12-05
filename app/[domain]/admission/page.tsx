import { Suspense } from "react";
import { requireTenantPage } from "@/lib/tenant";
import AdmissionForm from "@/components/public/admission-form";

interface PageProps {
  params: Promise<{ domain: string }>;
}

async function AdmissionContent({ params }: PageProps) {
  const { domain } = await params;
  const school = await requireTenantPage(domain, "admissionCrm");

  return (
    <section className="py-14 max-w-2xl mx-auto px-4 space-y-6">
      <div>
        <span
          style={{ color: "var(--accent)" }}
          className="text-xs font-bold uppercase tracking-[0.2em]"
        >
          Admissions Open
        </span>
        <h1
          style={{
            color: "var(--primary)",
            fontFamily: "var(--font-heading), serif",
          }}
          className="text-3xl sm:text-4xl font-bold mt-1"
        >
          Admission Enquiry — {school.name}
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          Fill out the form below and our admissions office will contact you with
          schedule and fee details.
        </p>
      </div>

      <div
        style={{ borderRadius: "var(--radius)" }}
        className="bg-white border border-slate-200 p-6 shadow-2xs"
      >
        <AdmissionForm schoolId={school.id} schoolName={school.name} schoolType={school.schoolType} />
      </div>
    </section>
  );
}

export default function AdmissionPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500">
          Loading admission form...
        </div>
      }
    >
      <AdmissionContent params={params} />
    </Suspense>
  );
}