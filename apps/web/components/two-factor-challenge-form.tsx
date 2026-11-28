"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";
import { API_URL } from "@/lib/api";
import { extractApiMessage } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const WHITESPACE_REGEX = /\s+/g;
const RECOVERY_STRIP_REGEX = /[\s-]+/g;
const RECOVERY_CODE_REGEX = /^[2-9A-HJKMNP-Z]{10}$/;

const totpChallengeSchema = z.object({
  code: z
    .string()
    .transform((value) => value.replace(WHITESPACE_REGEX, ""))
    .pipe(
      z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app."),
    ),
});

const recoveryChallengeSchema = z.object({
  code: z
    .string()
    .transform((value) => value.replace(RECOVERY_STRIP_REGEX, "").toUpperCase())
    .pipe(
      z
        .string()
        .regex(
          RECOVERY_CODE_REGEX,
          "Enter a valid 10-character recovery code (e.g. XXXXX-XXXXX).",
        ),
    ),
});

type ChallengeValues = z.input<typeof totpChallengeSchema>;

const RESOLVERS = {
  totp: zodResolver(totpChallengeSchema),
  recovery: zodResolver(recoveryChallengeSchema),
} as const;

type VerifyResponse = {
  usedRecoveryCode?: boolean;
  recoveryCodesRemaining?: number;
};

export function TwoFactorChallengeForm({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const [mode, setMode] = useState<"totp" | "recovery">("totp");
  const isRecovery = mode === "recovery";
  const form = useForm<ChallengeValues>({
    resolver: RESOLVERS[mode],
    defaultValues: { code: "" },
  });
  const { isSubmitting, errors } = form.formState;

  function toggleMode() {
    setMode((prev) => (prev === "totp" ? "recovery" : "totp"));
    form.reset({ code: "" });
  }

  async function onSubmit(values: ChallengeValues) {
    form.clearErrors("root");
    const submittedCode = isRecovery
      ? values.code.replace(RECOVERY_STRIP_REGEX, "").toUpperCase()
      : values.code.replace(WHITESPACE_REGEX, "");

    try {
      const response = await fetch(`${API_URL}/auth/2fa/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({ code: submittedCode }),
      });

      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = extractApiMessage(
          body,
          isRecovery
            ? "Invalid recovery code. Try again."
            : "Invalid authenticator code. Try again.",
        );
        toast.error(message);
        form.setError("root.server", { message });
        return;
      }

      const verifyResult =
        typeof body === "object" && body !== null ? (body as VerifyResponse) : null;
      if (verifyResult?.usedRecoveryCode) {
        const remaining = verifyResult.recoveryCodesRemaining;
        if (remaining === 0) {
          toast.warning(
            "Signed in with your last recovery code. Generate new recovery codes in Profile settings.",
          );
        } else if (typeof remaining === "number") {
          toast.warning(
            `Signed in with a recovery code. ${remaining} recovery ${remaining === 1 ? "code" : "codes"} remaining.`,
          );
        } else {
          toast.warning("Signed in with a recovery code.");
        }
      } else {
        toast.success("Signed in.");
      }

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
                {isRecovery ? "Recovery code" : "Authenticator code"}
              </FieldLabel>
              <Input
                {...field}
                id="auth-2fa-code"
                inputMode={isRecovery ? "text" : "numeric"}
                autoComplete={isRecovery ? "off" : "one-time-code"}
                spellCheck={isRecovery ? false : undefined}
                autoFocus
                placeholder={isRecovery ? "XXXXX-XXXXX" : "123456"}
                className={isRecovery ? "font-mono uppercase tracking-wider" : undefined}
                disabled={isSubmitting}
                aria-invalid={fieldState.invalid}
                aria-describedby={`auth-2fa-help${fieldState.invalid ? " auth-2fa-error" : ""}`}
              />
              <FieldDescription id="auth-2fa-help">
                {isRecovery
                  ? "Enter one of your single-use backup recovery codes."
                  : "Enter the 6-digit code from your authenticator app."}
              </FieldDescription>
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
          variant="outline"
          disabled={isSubmitting}
          onClick={toggleMode}
          className="w-full"
        >
          {isRecovery ? "Use an authenticator app code" : "Use a recovery code"}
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
