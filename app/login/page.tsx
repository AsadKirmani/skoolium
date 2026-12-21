import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AdminThemeProvider } from "@/components/admin/admin-theme-provider";
import { LoginForm } from "@/components/auth/login-form";
import { controlDb } from "@/lib/prisma/resolver";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In — Skoolium",
  description: "Sign in to manage your institution's website and admissions.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function LoginPage() {
  const session = await getSession();

  if (session) {
    if (session.role === "super_admin") {
      if (session.schoolId === null) {
        redirect("/super-admin");
      }
    } else if (session.schoolId) {
      const school = await controlDb.orm.public.Schools.select("id", "isActive")
        .where({ id: session.schoolId })
        .first();

      if (school?.isActive) {
        redirect("/admin");
      }
    }
  }

  return (
    <AdminThemeProvider>
      <div className="admin-theme">
        <LoginForm />
      </div>
    </AdminThemeProvider>
  );
}
