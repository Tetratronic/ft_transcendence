import { redirect } from "next/navigation";
import { getServerAdminJson, requireAdminSession } from "@/lib/admin-server";
import type { AdminUser, RoleMatrix } from "@/lib/admin-api";
import { UserPage } from "@/components/admin/users/user-page";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdminSession();
  if (!session) redirect("/dashboard");

  const { id } = await params;

  const [user, matrix] = await Promise.all([
    getServerAdminJson<AdminUser>(`/admin/users/${encodeURIComponent(id)}`),
    getServerAdminJson<RoleMatrix>("/admin/users/roles"),
  ]);

  if (!user || !matrix) redirect("/admin/users");

  return <UserPage actor={session} initialUser={user} matrix={matrix} />;
}
