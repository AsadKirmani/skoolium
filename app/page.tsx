import Link from "next/link";
import {
  FiArrowRight,
  FiBookOpen,
  FiGlobe,
  FiLayers,
  FiShield,
  FiUsers,
} from "react-icons/fi";

const LIVE_DEMOS = [
  {
    name: "Green Valley Public School",
    type: "K–12 School",
    slug: "greenvalley",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    description:
      "CBSE Mandatory Disclosure, TC Verification, Board Toppers, Transport Routes, and Admission CRM.",
  },
  {
    name: "Little Buds Preschool",
    type: "Preschool & Daycare",
    slug: "littlebuds",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    description:
      "Interactive Age Eligibility Calculator, Daycare & CCTV Safety Policy, Programmes, and Parent Reviews.",
  },
  {
    name: "Apex Institute of Technology",
    type: "College / Higher Ed",
    slug: "apexcollege",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    description:
      "NAAC & NIRF Disclosures, Placement Stats, UG/PG Courses, Faculty Directory, and Anti-Ragging Cells.",
  },
];

const FEATURES = [
  {
    icon: FiLayers,
    title: "Type-Aware Architecture",
    desc: "One platform that adapts automatically for Preschools, K–12 Schools, and Colleges.",
  },
  {
    icon: FiUsers,
    title: "Built-in Admission CRM",
    desc: "Capture enquiries from the website, track follow-up logs, and move leads across pipeline stages.",
  },
  {
    icon: FiGlobe,
    title: "Custom Domain Ready",
    desc: "Launch demos instantly on a shared path and connect any institution's own domain in minutes.",
  },
  {
    icon: FiShield,
    title: "Multi-Tenant Isolation",
    desc: "Every institution gets its own branded theme, admin panel, and isolated database scope.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white font-bold text-sm flex items-center justify-center">
              S
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900">
              Skoolium
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 px-3 py-2"
            >
              Admin Login
            </Link>
            <a
              href="#demos"
              className="text-xs sm:text-sm font-semibold bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition"
            >
              Live Demos
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="py-20 sm:py-24 px-4 border-b border-slate-100 bg-slate-50/50">
          <div className="max-w-4xl mx-auto text-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-slate-600 bg-white border border-slate-200 px-3 py-1 rounded-full">
              <FiBookOpen className="w-3.5 h-3.5" />
              Multi-Tenant Institution Platform
            </span>

            <h1 className="mt-6 text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
              Websites &amp; Admissions for{" "}
              <span className="text-slate-500">
                Schools, Preschools &amp; Colleges
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
              Launch a custom-branded institution website with Notices,
              Programmes, Faculty, Compliance Disclosures, and an integrated
              Admission CRM—managed from one clean dashboard.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#demos"
                className="inline-flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-lg text-sm font-semibold hover:bg-slate-800 transition"
              >
                Explore Live Demos <FiArrowRight className="w-4 h-4" />
              </a>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 bg-white border border-slate-300 text-slate-800 px-6 py-3 rounded-lg text-sm font-semibold hover:bg-slate-50 transition"
              >
                Open Admin Panel
              </Link>
            </div>
          </div>
        </section>

        {/* Live Demos */}
        <section id="demos" className="py-16 sm:py-20 px-4 max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Explore Live Institution Demos
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              See how Skoolium adapts its modules, layouts, and workflows for
              each institution type.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {LIVE_DEMOS.map((demo) => (
              <Link
                key={demo.slug}
                href={`/${demo.slug}`}
                className="group bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-400 hover:shadow-sm transition"
              >
                <div>
                  <span
                    className={`inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border ${demo.badgeClass}`}
                  >
                    {demo.type}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:underline">
                    {demo.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {demo.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-900">
                  <span className="font-mono text-slate-500">/{demo.slug}</span>
                  <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition">
                    Visit Demo <FiArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Core Capabilities */}
        <section className="py-16 px-4 bg-slate-50/70 border-t border-slate-200">
          <div className="max-w-6xl mx-auto grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-white border border-slate-200 rounded-xl p-5"
                >
                  <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-900 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-900">
                    {f.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-8 px-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Skoolium. Built for modern educational
        institutions.
      </footer>
    </div>
  );
}
