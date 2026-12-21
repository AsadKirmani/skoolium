import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  CheckCircle,
  Globe,
  Layers,
  Shield,
  Sliders,
  Users,
} from "lucide-react";
import { AdminThemeProvider } from "@/components/admin/admin-theme-provider";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";

const HERO_HIGHLIGHTS = [
  "CBSE & NAAC Disclosure Ready",
  "Online TC Verification",
  "WhatsApp & Call Follow-ups",
  "Custom Domain + SSL",
];

const LIVE_DEMOS = [
  {
    name: "Green Valley Public School",
    type: "K–12 School",
    slug: "greenvalley",
    badgeClass:
      "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400",
    accentBar: "from-blue-600 to-indigo-500",
    description:
      "Complete school website with statutory disclosures, bus routes, board toppers, and parent enquiry tracking.",
    highlights: ["CBSE Disclosure", "TC Verification", "Transport Routes"],
  },
  {
    name: "Little Buds Preschool",
    type: "Preschool & Daycare",
    slug: "littlebuds",
    badgeClass:
      "border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-400",
    accentBar: "from-amber-500 to-orange-500",
    description:
      "Parent-friendly centre portal with interactive age eligibility checks, daycare safety policies, and parent reviews.",
    highlights: ["Age Calculator", "CCTV & Safety", "Daycare Timings"],
  },
  {
    name: "Apex Institute of Technology",
    type: "College / Higher Ed",
    slug: "apexcollege",
    badgeClass:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    accentBar: "from-emerald-600 to-teal-500",
    description:
      "Higher-education portal tailored for degree programmes, placement highlights, faculty directories, and statutory cells.",
    highlights: ["NAAC & NIRF", "Placement Stats", "Anti-Ragging Cell"],
  },
];

const FEATURES = [
  {
    icon: Layers,
    title: "Type-Aware Architecture",
    desc: "Adapts sections, forms, and terminology automatically for Preschools, K–12 Schools, and Colleges.",
  },
  {
    icon: Users,
    title: "Built-in Admissions Desk",
    desc: "Capture website and walk-in enquiries, schedule parent follow-ups, and track every stage to confirmed admission.",
  },
  {
    icon: Award,
    title: "Compliance & TC Verification",
    desc: "Publish mandatory disclosure PDFs, school infrastructure data, and instant online Transfer Certificate lookup.",
  },
  {
    icon: Sliders,
    title: "Live Brand & Theme Controls",
    desc: "Customize colours, corner roundness, announcements, and active modules from School Settings with live preview.",
  },
  {
    icon: Globe,
    title: "Custom Domain Ready",
    desc: "Launch instantly on a shared demo path and connect an institution's own domain with automated SSL.",
  },
  {
    icon: Shield,
    title: "Isolated Workspaces & Roles",
    desc: "Dedicated tenant database isolation with role-based access for School Admins, Website Coordinators, and Admissions Officers.",
  },
];

export default function HomePage() {
  return (
    <AdminThemeProvider>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        {/* Top Navbar */}
        <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                <Layers className="size-4" />
              </div>
              <span className="text-base font-bold tracking-tight text-foreground">
                Skoolium
              </span>
            </Link>

            <nav className="hidden items-center gap-6 text-xs font-medium text-muted-foreground md:flex">
              <a href="#demos" className="transition hover:text-foreground">
                Live Demos
              </a>
              <a
                href="#capabilities"
                className="transition hover:text-foreground"
              >
                Capabilities
              </a>
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/login"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Admin Login
              </Link>
              <a
                href="#demos"
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                <span>Live Demos</span>
              </a>
            </div>
          </div>
        </header>

        <main className="flex-1">
          {/* Hero Section */}
          <section className="relative overflow-hidden border-b border-border/80 px-4 py-20 sm:px-6 sm:py-28">
            {/* Subtle Ambient Spotlight + Grid (Matches /login) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-15%,color-mix(in_oklab,var(--primary)_16%,transparent),transparent)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,color-mix(in_oklab,var(--border)_50%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklab,var(--border)_50%,transparent)_1px,transparent_1px)] bg-[size:3.25rem_3.25rem] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_30%,#000_45%,transparent_100%)]"
            />

            <div className="relative z-10 mx-auto max-w-4xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground shadow-xs backdrop-blur-xs">
                <BookOpen className="size-3.5 text-primary" />
                Education Website &amp; Admissions Cloud
              </span>

              <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl lg:leading-[1.08]">
                Websites &amp; Admissions for{" "}
                <span className="text-primary">
                  Schools, Preschools &amp; Colleges
                </span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
                Launch a custom-branded institution website with notices,
                programmes, faculty, compliance disclosures, and a built-in
                admissions desk—all managed from one clean dashboard.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="#demos"
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "h-11 px-6",
                  )}
                >
                  <span>Explore Live Demos</span>
                </a>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-11 px-6",
                  )}
                >
                  Open Admin Panel
                </Link>
              </div>

              {/* Concrete Proof Strip */}
              <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs font-medium text-muted-foreground">
                {HERO_HIGHLIGHTS.map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle className="size-3.5 shrink-0 text-primary" />
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Live Demos */}
          <section
            id="demos"
            className="mx-auto max-w-6xl scroll-mt-16 px-4 py-16 sm:px-6 sm:py-24"
          >
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                Interactive Sandboxes
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Explore Live Institution Demos
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                See how Skoolium adapts its public pages, compliance tools, and
                enquiry forms for each institution type.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {LIVE_DEMOS.map((demo) => (
                <Link
                  key={demo.slug}
                  href={`/${demo.slug}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-md"
                >
                  <div
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${demo.accentBar} opacity-85`}
                  />

                  <div>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${demo.badgeClass}`}
                    >
                      {demo.type}
                    </span>

                    <h3 className="mt-4 text-lg font-bold tracking-tight text-foreground transition group-hover:text-primary">
                      {demo.name}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {demo.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {demo.highlights.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-border/80 pt-4 text-xs font-semibold">
                    <span className="font-mono text-muted-foreground">
                      /{demo.slug}
                    </span>
                    <span className="inline-flex items-center gap-1 text-foreground transition group-hover:text-primary">
                      <span>Visit Demo</span>
                      <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Core Capabilities */}
          <section
            id="capabilities"
            className="scroll-mt-16 border-t border-border/80 bg-muted/35 px-4 py-16 sm:px-6 sm:py-24"
          >
            <div className="mx-auto max-w-6xl">
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                  Built for Real School Operations
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Everything Needed to Go Live Faster
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  No scattered plugins or developer bottlenecks—school staff can
                  update notices, photos, and enquiries in minutes.
                </p>
              </div>

              <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {FEATURES.map((f) => {
                  const Icon = f.icon;
                  return (
                    <div
                      key={f.title}
                      className="rounded-2xl border border-border bg-card p-6 shadow-xs transition hover:border-foreground/20"
                    >
                      <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </div>
                      <h3 className="mt-4 text-sm font-bold tracking-tight text-foreground">
                        {f.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {f.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Bottom CTA Strip */}
          <section className="px-4 py-16 sm:px-6">
            <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-card p-8 shadow-xs sm:flex-row sm:items-center sm:p-10">
              <div className="max-w-xl space-y-1.5">
                <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  Ready to see the admin workspace in action?
                </h2>
                <p className="text-sm text-muted-foreground">
                  Explore a public campus demo or sign in with your institution
                  credentials to manage notices, themes, and admission
                  enquiries.
                </p>
              </div>
              <div className="flex w-full shrink-0 flex-wrap items-center gap-3 sm:w-auto">
                <a
                  href="#demos"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "flex-1 sm:flex-initial",
                  )}
                >
                  View Demos
                </a>
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "flex-1 sm:flex-initial",
                  )}
                >
                  <span>Admin Login</span>
                </Link>
              </div>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="border-t border-border/80 px-4 py-8 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-muted-foreground sm:flex-row">
            <div className="flex items-center gap-2">
              <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Layers className="size-3.5" />
              </div>
              <span className="font-semibold text-foreground">Skoolium</span>
              <span>·</span>
              <span>© {new Date().getFullYear()} All rights reserved.</span>
            </div>

            <div className="flex items-center gap-5">
              <a href="#demos" className="transition hover:text-foreground">
                Demos
              </a>
              <a
                href="#capabilities"
                className="transition hover:text-foreground"
              >
                Capabilities
              </a>
              <Link href="/login" className="transition hover:text-foreground">
                Admin Login
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </AdminThemeProvider>
  );
}
