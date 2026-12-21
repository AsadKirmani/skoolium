import { redirect } from "next/navigation";
import { controlDb } from "@/lib/prisma/resolver";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import {
  UsersManager,
  type StaffUserItem,
} from "@/components/admin/staff/staff-manager";

export default async function AdminUsersPage() {
  const session = await getSession();

  if (!session || !session.schoolId) {
    redirect("/login");
  }

  if (!hasPermission(session.role, "school.users.manage")) {
    redirect("/admin");
  }

  const rows = await controlDb.orm.public.Users.select(
    "id",
    "name",
    "email",
    "role",
    "isActive",
    "createdAt",
  )
    .where({ schoolId: session.schoolId })
    .orderBy((u) => u.createdAt.desc())
    .all();

  const initialUsers: StaffUserItem[] = rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role as StaffUserItem["role"],
    isActive: u.isActive,
    createdAt: new Date(u.createdAt).toISOString(),
  }));

  return (
    <UsersManager
      initialUsers={initialUsers}
      currentUserId={session.userId}
    />
  );
}