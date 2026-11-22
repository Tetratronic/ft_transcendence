"use client";

import { toast } from "sonner";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import Image from "next/image";

import { LegalLinks } from "@/components/legal-links";
import { ResendVerificationForm } from "@/components/resend-verification-form";
import { API_URL } from "@/lib/api";
import {
  createAuthSchema,
  type AuthMode,
  type AuthValues,
} from "@/lib/auth-form-schema";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function AuthForm({
  mode,
  verificationStatus,
  backgroundSrc = "/images/login.avif",
}: {
  mode: AuthMode;
  verificationStatus?: "verified" | "invalid";
  backgroundSrc?: string;
}) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [resendEmail, setResendEmail] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const form = useForm<AuthValues>({
    resolver: zodResolver(createAuthSchema(mode)),
    defaultValues: {
      email: "",
      username: "",
      password: "",
      confirmPassword: "",
    },
  });
  // React Hook Form tracks this while the async submit handler is running.
  const { isSubmitting, errors } = form.formState;
  const formId = `auth-${mode}`;

  // handleSubmit supplies validated values, not a browser submit event.
  async function onSubmit(data: AuthValues) {
    form.clearErrors("root");
    setSuccessMessage(null);
    setResendEmail(null);
    const payload = isRegister
      ? {
          email: data.email,
          username: data.username,
          password: data.password,
          confirmPassword: data.confirmPassword,
        }
      : { email: data.email, password: data.password };

    try {
      const response = await fetch(`${API_URL}/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // Preserve the API's session cookies.
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const message =
          typeof body === "object" && body !== null && "message" in body
            ? Array.isArray(body.message)
              ? String(body.message[0])
              : String(body.message)
            : "Authentication failed. Check your details and try again.";
        if (!isRegister && typeof body === "object" && body !== null && "code" in body && body.code === "EMAIL_NOT_VERIFIED") {
          setResendEmail(data.email.trim().toLowerCase());
        }
        toast.error(message);
        form.setError("root.server", { message });
        return;
      }
      if (isRegister) {
        const body: unknown = await response.json().catch(() => null);

        const message =
          typeof body === "object" &&
            body !== null &&
            "message" in body &&
            typeof body.message === "string"
            ? body.message
            : "Account created. Check your email to confirm it.";

        toast.success(message);
        setSuccessMessage(message);
        setResendEmail(data.email.trim().toLowerCase());
        return;
      }
      toast.success("Signed in.");
      router.replace("/dashboard");
      router.refresh();
    } catch {
      const message = "The authentication service is unavailable. Please try again.";
      toast.error(message);
      form.setError("root.server", { message });
    }
  }

  return (
    <main className="dark relative flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-4 py-10 text-foreground">
       <Image
        src={backgroundSrc}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover opacity-50"
        />
      <Link href="/" className="relative font-mono text-md">
        Ring Zero
      </Link>
      <Card className="w-full max-w-md border-primary/10 bg-card/45  backdrop-blur-xl">
        <CardHeader>
          <CardTitle>
            <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
          </CardTitle>
          <CardDescription>
            {isRegister
              ? "Choose your handle and join the community."
              : "Sign in to continue to your community."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {verificationStatus === "verified" && (
            <p role="status" className="mb-4 text-sm text-muted-foreground">Email confirmed. You can now sign in.</p>
          )}
          {verificationStatus === "invalid" && (
            <p role="alert" className="mb-4 text-sm text-destructive">
              This verification link is invalid or has expired.{" "}
              <Link href="/resend-verification" className="underline underline-offset-4">Request a new verification email</Link>.
            </p>
          )}
          <form
            id={formId}
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
            aria-busy={isSubmitting}
          >
            <FieldGroup>
              {isRegister && (
                <Controller
                  name="username"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={`${formId}-username`} className="text-base">
                        Username
                      </FieldLabel>
                      <Input
                        {...field}
                        id={`${formId}-username`}
                        autoComplete="username"
                        placeholder="packet_smith"
                        disabled={isSubmitting}
                        aria-invalid={fieldState.invalid}
                        aria-describedby={`${formId}-username-help${fieldState.invalid ? ` ${formId}-username-error` : ""}`}
                      />
                      <FieldDescription id={`${formId}-username-help`}>
                        3–32 letters, numbers, underscores, or hyphens.
                      </FieldDescription>
                      {fieldState.invalid && (
                        <FieldError
                          id={`${formId}-username-error`}
                          errors={[fieldState.error]}
                        />
                      )}
                    </Field>
                  )}
                />
              )}
              <Controller
                name="email"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={`${formId}-email` } className="text-base">
                      Email address
                    </FieldLabel>
                    <Input
                      {...field}
                      id={`${formId}-email`}
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      disabled={isSubmitting}
                      aria-invalid={fieldState.invalid}
                      aria-describedby={
                        fieldState.invalid ? `${formId}-email-error` : undefined
                      }
                    />
                    {fieldState.invalid && (
                      <FieldError
                        id={`${formId}-email-error`}
                        errors={[fieldState.error]}
                      />
                    )}
                  </Field>
                )}
              />
              <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={`${formId}-password`} className="text-base">
                      Password
                    </FieldLabel>
                    <div className="relative">
                      <Input
                        {...field}
                        id={`${formId}-password`}
                        type={showPassword ? "text" : "password"}
                        autoComplete={
                          isRegister ? "new-password" : "current-password"
                        }
                        className="pr-11"
                        disabled={isSubmitting}
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          [
                            isRegister ? `${formId}-password-help` : "",
                            fieldState.invalid
                              ? `${formId}-password-error`
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" ") || undefined
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full"
                        disabled={isSubmitting}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        aria-controls={`${formId}-password`}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((visible) => !visible)}
                      >
                        {showPassword ? (
                          <EyeOffIcon aria-hidden="true" />
                        ) : (
                          <EyeIcon aria-hidden="true" />
                        )}
                      </Button>
                    </div>
                    {isRegister && (
                      <FieldDescription id={`${formId}-password-help`}>
                        Use 12–128 characters.
                      </FieldDescription>
                    )}
                    {fieldState.invalid && (
                      <FieldError
                        id={`${formId}-password-error`}
                        errors={[fieldState.error]}
                      />
                    )}
                  </Field>
                )}
              />
              {isRegister && (
                <Controller
                  name="confirmPassword"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={`${formId}-confirm-password`} className="text-base">
                        Confirm password
                      </FieldLabel>
                      <Input
                        {...field}
                        id={`${formId}-confirm-password`}
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        disabled={isSubmitting}
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          fieldState.invalid
                            ? `${formId}-confirm-password-error`
                            : undefined
                        }
                      />
                      {fieldState.invalid && (
                        <FieldError
                          id={`${formId}-confirm-password-error`}
                          errors={[fieldState.error]}
                        />
                      )}
                    </Field>
                  )}
                />
              )}
              {errors.root?.server?.message && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.root.server.message}
                </p>
              )}
              {!isRegister && (
                <Link href="/forgot-password" className="text-sm underline underline-offset-4">
                  Forgot password?
                </Link>
              )}
            </FieldGroup>
          </form>
        </CardContent>
        <CardFooter className="flex-col gap-4 border-primary/50 bg-card/15">
          {/* The button is outside the form, so link it using the form attribute. */}
          <Button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            className="w-full"
          >
            {isSubmitting
              ? "Please wait…"
              : isRegister
                ? "Create account"
                : "Sign in"}
          </Button>
          {successMessage && (
            <p role="status" className="text-sm text-emerald-500">
              {successMessage}
            </p>
          )}
          {resendEmail && (
            <ResendVerificationForm key={resendEmail} email={resendEmail} initialCooldown={isRegister ? 60 : 0} />
          )}
          {!isRegister && !resendEmail && (
            <Link href="/resend-verification" className="text-sm underline underline-offset-4">Need a verification email?</Link>
          )}
          <a
            href={`${API_URL}/auth/github`}
            className={buttonVariants({
              variant: "outline",
              className: "w-full",
            })}
          >
            Continue with GitHub
          </a>
          <p className="text-center text-sm text-muted-foreground">
            {isRegister
              ? "Already have an account? "
              : "New to Ring Zero? "}
            <Link
              className="font-medium text-foreground underline underline-offset-4"
              href={isRegister ? "/login" : "/register"}
            >
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </CardFooter>
      </Card>
      <div className="relative">
        <LegalLinks />
      </div>
    </main>
  );
}
