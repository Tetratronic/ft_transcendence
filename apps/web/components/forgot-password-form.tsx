"use client";

import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { PasswordRecoveryFrame } from "@/components/password-recovery-frame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: `${window.location.origin}/reset-password` });
      if (result.error) { setError(result.error.message ?? "Unable to request a reset. Please try again."); return; }
      setSent(true);
    } catch { setError("The authentication service is unavailable. Please try again."); }
    finally { setBusy(false); }
  }

  return (
    <PasswordRecoveryFrame title={sent ? "Check your inbox" : "Forgot your password?"} description={sent ? "Your next step is in your email." : "Enter your email and we’ll send you a link to reset your password."}>
      {sent ? <div className="space-y-5">
        <p role="status" className="text-sm leading-6">If an account exists for that email, you’ll receive a reset link shortly. Check your spam folder too. The link expires in one hour.</p>
        <Button type="button" variant="outline" className="w-full" onClick={() => { setSent(false); setError(""); }}>Try another email</Button>
      </div> : <form onSubmit={submit} aria-busy={busy}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="recovery-email">Email address</FieldLabel>
            <Input id="recovery-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={320} value={email} onChange={event => setEmail(event.target.value)} disabled={busy} />
          </Field>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full">{busy ? "Sending…" : "Send reset link"}</Button>
        </FieldGroup>
      </form>}
    </PasswordRecoveryFrame>
  );
}
