"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import Image from "next/image";

import { authClient } from "@/lib/auth-client";
import {
  createAuthSchema,
  type AuthMode,
  type AuthValues,
} from "@/lib/auth-form-schema";
import { Button } from "@/components/ui/button";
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

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<AuthValues>({
    resolver: zodResolver(createAuthSchema(mode)),
    defaultValues: { email: "", username: "", password: "" },
  });
  // React Hook Form tracks this while the async submit handler is running.
  const { isSubmitting, errors } = form.formState;
  const formId = `auth-${mode}`;

  // handleSubmit supplies validated values, not a browser submit event.
  async function onSubmit(data: AuthValues) {
    form.clearErrors("root");
    setNotice("");
    try {
      const result = isRegister
        ? await authClient.signUp.email({ email: data.email, password: data.password, name: data.username, username: data.username, callbackURL: `${window.location.origin}/login` })
        : await authClient.signIn.email({ email: data.email, password: data.password });
      if (result.error) {
        form.setError("root.server", { message: result.error.message ?? "Authentication failed." });
        return;
      }
      if (isRegister) {
        setNotice("Check your inbox to confirm your email, then sign in.");
        return;
      }
      if (result.data && "twoFactorRedirect" in result.data && result.data.twoFactorRedirect) return;
      router.replace("/dashboard");
      router.refresh();
    } catch {
      form.setError("root.server", {
        message: "The authentication service is unavailable. Please try again.",
      });
    }
  }

  return (
    <main className="dark relative isolate flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-4 py-10 text-foreground">
       <Image
        src="/images/m.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="pointer-events-none -z-10 object-cover opacity-50"
        />
      <Link href="/" className="font-mono text-md">
        ft_transcendence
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
          <form
            id={formId}
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
            aria-busy={isSubmitting}
          >
            <FieldGroup>
              {notice && <p role="status" className="text-sm">{notice}</p>}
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
                    <div className="flex items-center justify-between gap-4">
                      <FieldLabel htmlFor={`${formId}-password`} className="text-base">Password</FieldLabel>
                      {!isRegister && <Link href="/forgot-password" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Forgot password?</Link>}
                    </div>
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
              {errors.root?.server?.message && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.root.server.message}
                </p>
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
          <Button type="button" variant="outline" className="w-full" disabled={isSubmitting} onClick={async () => {
            try {
              const { error } = await authClient.signIn.social({ provider: "github", callbackURL: `${window.location.origin}/dashboard`, errorCallbackURL: `${window.location.origin}/login` });
              if (error) form.setError("root.server", { message: error.message ?? "GitHub sign-in failed." });
            } catch { form.setError("root.server", { message: "GitHub sign-in is unavailable." }); }
          }}>Continue with GitHub</Button>
          <p className="text-center text-sm text-muted-foreground">
            {isRegister
              ? "Already have an account? "
              : "New to Transcendence? "}
            <Link
              className="font-medium text-foreground underline underline-offset-4"
              href={isRegister ? "/login" : "/register"}
            >
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}
