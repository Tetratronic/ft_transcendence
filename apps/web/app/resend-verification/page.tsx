import Link from "next/link";
import { LegalLinks } from "@/components/legal-links";
import { ResendVerificationForm } from "@/components/resend-verification-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ResendVerificationPage() {
  return (
    <main className="dark flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-4 py-10 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            <h1>Confirm your email</h1>
          </CardTitle>
          <CardDescription>
            Missing your email or using an expired link? Request a new
            verification email.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResendVerificationForm />
        </CardContent>
        <CardFooter>
          <Link href="/login" className="text-sm underline underline-offset-4">
            Back to sign in
          </Link>
        </CardFooter>
      </Card>
      <LegalLinks />
    </main>
  );
}
