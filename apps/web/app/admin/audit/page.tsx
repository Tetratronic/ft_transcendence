import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/admin-server";
import { hasPermission } from "@/lib/admin-permissions";
import { AuditLogPage } from "@/components/admin/audit-log";

export default async function AdminAuditPage() {
  const session = await requireAdminSession();
  if (!session) redirect("/dashboard");
  if (!hasPermission(session.permissions, "audit.read")) redirect("/admin");
  return <AuditLogPage actor={session} />;
}
