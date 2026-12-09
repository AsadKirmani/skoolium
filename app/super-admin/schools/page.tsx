import SchoolsManager from "@/components/super-admin/schools/schools-manager";

export default function SuperAdminSchoolsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Onboarded Schools</h1>
        <p className="text-sm text-slate-500">
          Create new school tenants, assign subdomains, or suspend inactive accounts.
        </p>
      </div>
      <SchoolsManager />
    </div>
  );
}