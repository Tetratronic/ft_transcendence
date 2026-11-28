"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";
import { API_URL } from "@/lib/api";
import { extractApiMessage } from "@/lib/api-client";
import { twoFactorCodeField } from "@/lib/auth-form-schema";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const challengeSchema = z.object({ code: twoFactorCodeField });

type ChallengeValues = z.input<typeof challengeSchema>;

const CHALLENGE_RESOLVER = zodResolver(challengeSchema);

export function TwoFactorChallengeForm({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const form = useForm<ChallengeValues>({
    resolver: CHALLENGE_RESOLVER,
    defaultValues: { code: "" },
  });
  const { isSubmitting, errors } = form.formState;

  async function onSubmit(values: ChallengeValues) {
    form.clearErrors("root");
    try {
      const response = await fetch(`${API_URL}/auth/2fa/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({ code: values.code }),
      });

      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const message = extractApiMessage(
          body,
          "Invalid code. Try again.",
        );
        toast.error(message);
        form.setError("root.server", { message });
        return;
      }

      toast.success("Signed in.");
      router.replace("/dashboard");
      router.refresh();
    } catch {
      const message =
        "The authentication service is unavailable. Try again.";
      toast.error(message);
      form.setError("root.server", { message });
    }
  }

  return (
    <form
      id="auth-two-factor"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
      aria-busy={isSubmitting}
      className="space-y-4"
    >
      <FieldGroup>
        <Controller
          name="code"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="auth-2fa-code" className="text-base">
                Authenticator or recovery code
              </FieldLabel>
              <Input
                {...field}
                id="auth-2fa-code"
                autoCapitalize="none"
                spellCheck={false}
                autoComplete="one-time-code"
                autoFocus
                disabled={isSubmitting}
                aria-invalid={fieldState.invalid}
                aria-describedby={fieldState.invalid ? "auth-2fa-error" : undefined}
              />
              {fieldState.invalid ? (
                <FieldError id="auth-2fa-error" errors={[fieldState.error]} />
              ) : null}
            </Field>
          )}
        />
        {errors.root?.server?.message ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.server.message}
          </p>
        ) : null}
      </FieldGroup>

      <div className="flex flex-col gap-2 pt-2">
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Verifying…" : "Verify and sign in"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={isSubmitting}
          onClick={onBack}
          className="w-full"
        >
          Back to sign in
        </Button>
      </div>
    </form>
  );
}
