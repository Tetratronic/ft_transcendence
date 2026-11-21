import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/admin-server";
import { AdminOverview } from "@/components/admin/admin-overview";

export default async function AdminPage() {
  const session = await requireAdminSession();
  if (!session) redirect("/dashboard");
  return <AdminOverview actor={session} />;
}
