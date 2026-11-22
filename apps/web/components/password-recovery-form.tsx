"use client";

import { toast } from "sonner";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import * as z from "zod";
import { API_URL } from "@/lib/api";
import { LegalLinks } from "@/components/legal-links";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/password-recovery-schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type RecoveryValues = { email: string; token: string; password: string; confirmPassword: string };

export function PasswordRecoveryForm({ mode, token = "" }: { mode: "forgot-password" | "reset-password"; token?: string }) {
  const isReset = mode === "reset-password";
  const invalidLink = isReset && !/^[a-f0-9]{64}$/.test(token);
  const [success, setSuccess] = useState<string | null>(null);
  const schema = isReset
    ? resetPasswordSchema.safeExtend({ email: z.string() })
    : forgotPasswordSchema.extend({ token: z.string(), password: z.string(), confirmPassword: z.string() });
  const form = useForm<RecoveryValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", token, password: "", confirmPassword: "" },
  });
  const { isSubmitting, errors } = form.formState;

  async function onSubmit(values: RecoveryValues) {
    form.clearErrors("root");
    try {
      const response = await fetch(`${API_URL}/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify(isReset ? { token: values.token, password: values.password } : { email: values.email }),
      });
      const body: unknown = await response.json().catch(() => null);
      const message = typeof body === "object" && body !== null && "message" in body
        ? Array.isArray(body.message) ? String(body.message[0]) : String(body.message)
        : response.ok ? "Request completed successfully." : "Unable to complete your request. Please try again.";
      if (!response.ok) {
        toast.error(message);
        form.setError("root.server", { message });
        return;
      }
      toast.success(message);
      setSuccess(message);
      form.reset();
    } catch {
      const message = "The authentication service is unavailable. Please try again.";
      toast.error(message);
      form.setError("root.server", { message });
    }
  }

  return (
    <main className="dark relative flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-4 py-10 text-foreground">
      <Image src="/images/login.avif" alt="" fill priority sizes="100vw" className="object-cover opacity-50" />
      <Link href="/" className="relative font-mono">Ring Zero</Link>
      <Card className="w-full max-w-md border-primary/10 bg-card/45 backdrop-blur-xl">
        <CardHeader>
          <CardTitle><h1>{isReset ? "Choose a new password" : "Forgot your password?"}</h1></CardTitle>
          <CardDescription>{isReset ? "Set a new password for your account." : "Enter your account email and we’ll send you a reset link."}</CardDescription>
        </CardHeader>
        <CardContent>
          {invalidLink ? (
            <p role="alert">This reset link is invalid. Request a new link to recover your account.</p>
          ) : success ? (
            <p role="status">{success}</p>
          ) : (
            <form id={mode} noValidate onSubmit={form.handleSubmit(onSubmit)} aria-busy={isSubmitting}>
              <FieldGroup>
                {!isReset ? (
                  <Controller name="email" control={form.control} render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="recovery-email">Email address</FieldLabel>
                      <Input {...field} id="recovery-email" type="email" autoComplete="email" placeholder="you@example.com" disabled={isSubmitting} aria-invalid={fieldState.invalid} aria-describedby={fieldState.invalid ? "recovery-email-error" : undefined} />
                      {fieldState.invalid && <FieldError id="recovery-email-error" errors={[fieldState.error]} />}
                    </Field>
                  )} />
                ) : (
                  <>
                    <Controller name="password" control={form.control} render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="recovery-password">New password</FieldLabel>
                        <Input {...field} id="recovery-password" type="password" autoComplete="new-password" disabled={isSubmitting} aria-invalid={fieldState.invalid} aria-describedby={`recovery-password-help${fieldState.invalid ? " recovery-password-error" : ""}`} />
                        <FieldDescription id="recovery-password-help">Use 12–128 characters.</FieldDescription>
                        {fieldState.invalid && <FieldError id="recovery-password-error" errors={[fieldState.error]} />}
                      </Field>
                    )} />
                    <Controller name="confirmPassword" control={form.control} render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="recovery-confirm">Confirm new password</FieldLabel>
                        <Input {...field} id="recovery-confirm" type="password" autoComplete="new-password" disabled={isSubmitting} aria-invalid={fieldState.invalid} aria-describedby={fieldState.invalid ? "recovery-confirm-error" : undefined} />
                        {fieldState.invalid && <FieldError id="recovery-confirm-error" errors={[fieldState.error]} />}
                      </Field>
                    )} />
                  </>
                )}
                {errors.root?.server?.message && <p role="alert" className="text-sm text-destructive">{errors.root.server.message}</p>}
              </FieldGroup>
            </form>
          )}
        </CardContent>
        <CardFooter className="flex-col gap-4">
          {!invalidLink && !success && <Button type="submit" form={mode} className="w-full" disabled={isSubmitting}>{isSubmitting ? "Please wait…" : isReset ? "Reset password" : "Send reset link"}</Button>}
          {isReset && !success && <Link href="/forgot-password" className="text-sm underline underline-offset-4">Request a new reset link</Link>}
          <Link href="/login" className="text-sm underline underline-offset-4">Back to sign in</Link>
        </CardFooter>
      </Card>
      <div className="relative">
        <LegalLinks />
      </div>
    </main>
  );
}
