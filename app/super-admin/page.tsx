import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  FiGrid,
  FiGlobe,
  FiUsers,
  FiLayers,
  FiArrowRight,
  FiExternalLink,
} from "react-icons/fi";
import { getSession } from "@/lib/auth";
import { ROOT_DOMAIN, PROTOCOL } from "@/lib/url-helpers";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { controlDb } from "@/lib/prisma/resolver";

export const dynamic = "force-dynamic";

function SuperAdminSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-2 h-7 w-16" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-48" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

async function SuperAdminOverviewContent() {
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    redirect("/login");
  }

  const [schools, usersRows] = await Promise.all([
    controlDb.orm.public.Schools.select(
      "id",
      "name",
      "slug",
      "customDomain",
      "schoolType",
      "provisioningStatus",
      "isActive",
      "createdAt",
    )
      .orderBy((s) => s.createdAt.desc())
      .all(),
    controlDb.orm.public.Users.select("id").all(),
  ]);

  const pendingProvisioning = schools.filter(
    (s) => s.provisioningStatus === "pending",
  ).length;

  const totalSchools = schools.length;
  const activeSchools = schools.filter((s) => s.isActive).length;
  const customDomainCount = schools.filter((s) =>
    Boolean(s.customDomain),
  ).length;

  const k12Count = schools.filter((s) => s.schoolType === "k12").length;
  const preschoolCount = schools.filter(
    (s) => s.schoolType === "preschool",
  ).length;
  const collegeCount = schools.filter((s) => s.schoolType === "college").length;

  const recentSchools = schools.slice(0, 5);

  const cards = [
    {
      title: "Total Institutions",
      value: totalSchools,
      subtext: `${activeSchools} active • ${totalSchools - activeSchools} suspended`,
      icon: FiGrid,
    },
    {
      title: "Institution Split",
      value: `${k12Count} / ${preschoolCount} / ${collegeCount}`,
      subtext: "K–12 / Preschool / College",
      icon: FiLayers,
    },
    {
      title: "Custom Domains",
      value: customDomainCount,
      subtext: `${totalSchools - customDomainCount} on demo path`,
      icon: FiGlobe,
    },
    {
      title: "Platform Accounts",
      value: usersRows.length,
      subtext:
        pendingProvisioning > 0
          ? `${pendingProvisioning} tenant(s) pending DB setup`
          : "All active tenants provisioned",
      icon: FiUsers,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Skoolium Platform
          </span>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Super Admin Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Overview of all onboarded institutions, domains, and admission
            activity.
          </p>
        </div>

        <Link
          href="/super-admin/schools"
          className={buttonVariants({ size: "sm", className: "w-fit gap-2" })}
        >
          <span>Manage All Schools</span>
          <FiArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title} className="justify-between">
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div>
                  <CardDescription className="text-xs font-semibold uppercase tracking-wider">
                    {card.title}
                  </CardDescription>
                  <CardTitle className="mt-2 text-2xl font-bold">
                    {card.value}
                  </CardTitle>
                </div>
                <div className="shrink-0 rounded-lg bg-primary/10 p-2.5 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">{card.subtext}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="overflow-hidden py-0">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border px-5 py-4">
          <CardTitle className="text-sm font-bold">
            Recently Onboarded Institutions
          </CardTitle>
          <Link
            href="/super-admin/schools"
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "h-7 gap-1 px-2 text-xs text-primary",
            })}
          >
            <span>View All</span>
            <FiArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>

        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="px-5">Institution</TableHead>
              <TableHead className="px-5">Type</TableHead>
              <TableHead className="px-5">Live URL</TableHead>
              <TableHead className="px-5">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentSchools.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="px-5 py-8 text-center text-muted-foreground"
                >
                  No institutions onboarded yet.
                </TableCell>
              </TableRow>
            ) : (
              recentSchools.map((school) => {
                const liveUrl = school.customDomain
                  ? `https://${school.customDomain}`
                  : `${PROTOCOL}://${ROOT_DOMAIN}/${school.slug}`;
                const displayUrl =
                  school.customDomain || `${ROOT_DOMAIN}/${school.slug}`;

                return (
                  <TableRow key={school.id}>
                    <TableCell className="px-5 font-semibold text-foreground">
                      {school.name}
                    </TableCell>
                    <TableCell className="px-5">
                      <Badge variant="secondary" className="uppercase">
                        {school.schoolType}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-5">
                      <a
                        href={liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-xs text-primary hover:underline"
                      >
                        <span>{displayUrl}</span>
                        <FiExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </TableCell>
                    <TableCell className="px-5">
                      {!school.isActive ||
                      school.provisioningStatus === "suspended" ? (
                        <Badge variant="destructive">Suspended</Badge>
                      ) : school.provisioningStatus === "pending" ? (
                        <Badge
                          variant="outline"
                          className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                        >
                          Pending DB
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        >
                          Active
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

export default function SuperAdminDashboardPage() {
  return (
    <Suspense fallback={<SuperAdminSkeleton />}>
      <SuperAdminOverviewContent />
    </Suspense>
  );
}
