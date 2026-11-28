import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/admin-server";
import { UsersPage } from "@/components/admin/users/users-page";

export default async function AdminUsersPage() {
  const session = await requireAdminSession();
  if (!session) redirect("/dashboard");
  return <UsersPage actor={session} />;
}
