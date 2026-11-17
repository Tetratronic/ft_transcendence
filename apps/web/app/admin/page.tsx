import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { SERVER_API_URL } from "@/lib/api";
import { getAdminSession } from "@/lib/admin-session";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Workspace",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const token = (await cookies()).get("access_token")?.value;
  const user = await getAdminSession(
    SERVER_API_URL,
    token ? `access_token=${token}` : "",
  );
  if (!user) redirect("/dashboard");
  return <AdminDashboard actor={user} />;
}
