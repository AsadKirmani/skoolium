import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import TcManager from "@/components/admin/tc-manager";

export default async function AdminTcPage() {
  const session = await getSession();
  if (!session || !session.schoolId) {
    redirect("/admin/login");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Transfer Certificates (TC)
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Publish and verify issued Transfer Certificates for public online verification.
        </p>
      </div>

      <TcManager />
    </div>
  );
}