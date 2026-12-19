import { requirePublicPage } from "@/lib/guards";
import TcVerificationForm from "@/components/public/tc-verification-form";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ domain: string }>;
}

export default async function TcVerificationPage({ params }: PageProps) {
  const { domain } = await params;
  const { school } = await requirePublicPage(domain, {
    module: "tcVerification",
  });

  return (
    <section className="mx-auto max-w-2xl space-y-6 px-4 py-14">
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
          className="mt-1 text-3xl font-bold sm:text-4xl"
        >
          Transfer Certificate Verification
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Verify a Transfer Certificate (TC) issued by{" "}
          <strong className="text-slate-900">{school.name}</strong> using the TC
          number and admission number.
        </p>
      </div>

      <div
        style={{ borderRadius: "var(--radius)" }}
        className="border border-slate-200 bg-white p-6 shadow-2xs"
      >
        <TcVerificationForm schoolName={school.name} />
      </div>
    </section>
  );
}
