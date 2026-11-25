import { AuthForm } from "@/components/auth-form";
import { GuestOnly } from "@/components/guest-only";
import { redirectIfAuthenticated } from "@/lib/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    verified?: string;
    verification?: string;
    twoFactor?: string;
  }>;
}) {
  await redirectIfAuthenticated();
  const params = await searchParams;
  const verificationStatus =
    params.verified === "1"
      ? "verified"
      : params.verification === "invalid"
        ? "invalid"
        : undefined;

  return (
    <GuestOnly>
      <AuthForm
        mode="login"
        verificationStatus={verificationStatus}
        initialTwoFactor={params.twoFactor === "1"}
        backgroundSrc="/images/login.jpg"
      />
    </GuestOnly>
  );
}
