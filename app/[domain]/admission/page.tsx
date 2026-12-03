import { notFound } from "next/navigation";
import { getSchoolByDomain } from "@/lib/tenant";
import AdmissionForm from "@/components/public/admission-form";

interface PageProps {
  params: Promise<{ domain: string }>;
}

export default async function PublicAdmissionPage({ params }: PageProps) {
  const { domain } = await params;
  const school = await getSchoolByDomain(domain);

  if (!school || !school.enabledModules.admissionCrm) {
    notFound();
  }

  return (
    <section className="py-14 max-w-2xl mx-auto px-4">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
          Admissions Open
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary mt-1">
          Admission Enquiry
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          Fill out the form below to enquire about admissions at{" "}
          <strong className="text-slate-900">{school.name}</strong>.
        </p>
      </div>

      <AdmissionForm
        schoolId={school.id}
        schoolName={school.name}
        whatsapp={school.whatsapp}
      />
    </section>
  );
}