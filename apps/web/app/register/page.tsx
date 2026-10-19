import { AuthForm } from "@/components/auth-form";
import { GuestOnly } from "@/components/guest-only";
import { redirectIfAuthenticated } from "@/lib/auth";

export default async function RegisterPage() {
  await redirectIfAuthenticated();
  return <GuestOnly><AuthForm mode="register" /></GuestOnly>;
}
