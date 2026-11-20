import { notFound, redirect } from "next/navigation";
import {
  requireAdminSession,
  serverAdminFetch,
} from "@/lib/admin-server";
import type { AdminUserDetail, RoleMatrix } from "@/lib/admin-api";
import { AdminUserDetail as UserDetailView } from "@/components/admin/user-detail";

export default async function AdminUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireAdminSession();
  if (!session) redirect("/dashboard");

  const [userResponse, rolesResponse] = await Promise.all([
    serverAdminFetch(`/admin/users/${encodeURIComponent(id)}`),
    serverAdminFetch("/admin/users/roles"),
  ]);

  if (!userResponse || userResponse.status === 404) notFound();
  if (!userResponse.ok || !rolesResponse?.ok) redirect("/admin/users");

  const user = (await userResponse.json()) as AdminUserDetail;
  const matrix = (await rolesResponse.json()) as RoleMatrix;

  return <UserDetailView actor={session} user={user} matrix={matrix} />;
}
