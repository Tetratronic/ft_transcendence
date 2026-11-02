"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { PasswordRecoveryFrame } from "@/components/password-recovery-frame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";

export function ResetPasswordForm({ token, invalid }: { token?: string; invalid: boolean }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [invalidLink, setInvalidLink] = useState(invalid || !token);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !token) return;
    setError("");
    if (password.length < 12 || password.length > 128) { setError("Use 12–128 characters for your password."); return; }
    if (password !== confirmation) { setError("Your passwords don’t match."); return; }
    setBusy(true);
    try {
      const result = await authClient.resetPassword({ token, newPassword: password });
      if (result.error) {
        if (result.error.code === "INVALID_TOKEN") setInvalidLink(true);
        else setError(result.error.message ?? "Unable to reset your password. Please try again.");
        return;
      }
      setPassword(""); setConfirmation(""); setDone(true);
      window.history.replaceState(null, "", "/reset-password");
    } catch { setError("The authentication service is unavailable. Please try again."); }
    finally { setBusy(false); }
  }

  return (
    <PasswordRecoveryFrame
      title={done ? "Password reset" : invalidLink ? "This link is no longer valid" : "Choose a new password"}
      description={done ? "You can now sign in with your new password." : invalidLink ? "Your reset link is missing, expired, or has already been used." : "Create a new password to get back into your account."}
    >
      {done ? <p role="status" className="text-sm leading-6">Your password has been updated and existing sessions have been signed out.</p>
        : invalidLink ? <Link href="/forgot-password" className="text-sm font-medium underline underline-offset-4">Request a new reset link</Link>
        : <form onSubmit={submit} aria-busy={busy}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="new-password">New password</FieldLabel>
              <div className="relative">
                <Input id="new-password" name="newPassword" type={visible ? "text" : "password"} autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)} disabled={busy} className="pr-11" aria-describedby="password-requirements" />
                <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full" disabled={busy} aria-label={visible ? "Hide passwords" : "Show passwords"} aria-pressed={visible} aria-controls="new-password confirm-password" onClick={() => setVisible(!visible)}>
                  {visible ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
                </Button>
              </div>
              <FieldDescription id="password-requirements">Use 12–128 characters.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="confirm-password">Confirm new password</FieldLabel>
              <Input id="confirm-password" name="confirmPassword" type={visible ? "text" : "password"} autoComplete="new-password" minLength={12} maxLength={128} required value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={busy} />
            </Field>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy}>{busy ? "Resetting…" : "Reset password"}</Button>
          </FieldGroup>
        </form>}
    </PasswordRecoveryFrame>
  );
}
