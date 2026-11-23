import { redirect } from "next/navigation";
import {
  getServerAdminJson,
  requireAdminSession,
} from "@/lib/admin-server";
import { hasPermission } from "@/lib/admin-permissions";
import type { RoleMatrix as Matrix } from "@/lib/admin-api";
import { RoleMatrix } from "@/components/admin/role-matrix";

export default async function AdminRolesPage() {
  const session = await requireAdminSession();
  if (!session) redirect("/dashboard");
  if (!hasPermission(session.permissions, "users.role.assign")) {
    redirect("/admin");
  }

  const matrix = await getServerAdminJson<Matrix>("/admin/users/roles");
  if (!matrix) redirect("/admin");

  return <RoleMatrix matrix={matrix} />;
}
