import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage() {
  const session = await getSession();

  if (session) {
    redirect(
      session.role === "super_admin" ? "/super-admin" : "/admin",
    );
  }

  return <LoginForm />;
}