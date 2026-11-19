import { AuthForm } from "@/components/auth-form";
import { GuestOnly } from "@/components/guest-only";
import { redirectIfAuthenticated } from "@/lib/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ verified?: string; verification?: string }>;
}) {
  const params = await searchParams;
  const verificationStatus =
    params.verified === "1"
      ? "verified"
      : params.verification === "invalid"
        ? "invalid"
        : undefined;
  await redirectIfAuthenticated();
  return (
    <GuestOnly>
      <AuthForm
        mode="login"
        verificationStatus={verificationStatus}
        backgroundSrc="/images/login.avif"
      />
    </GuestOnly>
  );
}
