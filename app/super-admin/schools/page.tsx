import SchoolsManager from "@/components/super-admin/schools/schools-manager";

export default function SuperAdminSchoolsPage() {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Tenant Directory
        </span>
        <h1 className="mt-0.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Onboarded Schools
        </h1>
        <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
          Create new school tenants, connect custom domains via Vercel, or suspend inactive accounts.
        </p>
      </div>
      <SchoolsManager />
    </div>
  );
}