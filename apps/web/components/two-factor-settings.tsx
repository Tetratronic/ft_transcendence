"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, KeyRound, Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch, extractApiMessage } from "@/lib/api-client";
import { twoFactorCodeField } from "@/lib/auth-form-schema";

type TwoFactorStatus = { enabled: boolean; hasPassword: boolean };
type SetupPayload = { qr: string; manualKey: string };
type Panel =
  | { kind: "idle" | "disable" | "replace" }
  | ({ kind: "setup" } & SetupPayload)
  | { kind: "codes"; recoveryCodes: string[] };

const WHITESPACE_REGEX = /\s+/g;
const TOTP_CODE_REGEX = /^\d{6}$/;
const recoveryCodesResponse = z.object({ recoveryCodes: z.array(z.string()).min(1) });

async function fetchTwoFactorStatus(signal?: AbortSignal): Promise<TwoFactorStatus> {
  const res = await apiFetch("/auth/2fa/status", { signal });
  if (!res.ok) throw new Error("Could not load two-factor authentication status.");
  return (await res.json()) as TwoFactorStatus;
}

export function TwoFactorSettings() {
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [panel, setPanel] = useState<Panel>({ kind: "idle" });
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchTwoFactorStatus(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setStatus(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Could not load two-factor authentication settings.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  function openPanel(next: Panel) {
    setPanel(next);
    setCopied(false);
    setCode("");
    setPassword("");
    setError(null);
  }

  async function startSetup() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch("/auth/2fa/setup", { method: "POST" });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) throw new Error(extractApiMessage(body, "Could not start two-factor authentication setup."));
      openPanel({ ...(body as SetupPayload), kind: "setup" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not start two-factor authentication setup.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function submitAuthenticatorCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = code.replace(WHITESPACE_REGEX, "");
    if (!TOTP_CODE_REGEX.test(trimmed)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setSubmitting(true);
    try {
      const enabling = panel.kind === "setup";
      const res = await apiFetch(enabling ? "/auth/2fa/enable" : "/auth/2fa/recovery-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) throw new Error(extractApiMessage(body, "Invalid authenticator code."));
      setStatus((current) => current && { ...current, enabled: true });
      const codes = recoveryCodesResponse.safeParse(body);
      if (!codes.success) {
        openPanel({ kind: "idle" });
        throw new Error("Could not display recovery codes. Generate new codes to save a set.");
      }
      openPanel({ kind: "codes", recoveryCodes: codes.data.recoveryCodes });
      toast.success(enabling ? "Two-factor authentication enabled." : "New recovery codes generated.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not generate recovery codes.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function submitDisable(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsedCode = twoFactorCodeField.safeParse(code);
    if (status?.hasPassword && password.length === 0) {
      setError("Enter your current password.");
      return;
    }
    if (!parsedCode.success) {
      setError(parsedCode.error.issues[0].message);
      return;
    }

    setSubmitting(true);
    try {
      const payload = status?.hasPassword ? { password, code: parsedCode.data } : { code: parsedCode.data };
      const res = await apiFetch("/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) throw new Error(extractApiMessage(body, "Could not disable two-factor authentication."));
      openPanel({ kind: "idle" });
      setStatus((current) => current && { ...current, enabled: false });
      toast.success("Two-factor authentication disabled.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not disable two-factor authentication.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function copyToClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard.");
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  }

  if (loading) return <Skeleton className="h-44 w-full" />;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            {status?.enabled ? (
              <ShieldCheck className="size-5 text-emerald-500" aria-hidden="true" />
            ) : (
              <ShieldOff className="size-5 text-muted-foreground" aria-hidden="true" />
            )}
            Two-factor authentication
          </CardTitle>
          {status ? (
            <Badge variant={status.enabled ? "default" : "secondary"}>
              {status.enabled ? "Enabled" : "Not enabled"}
            </Badge>
          ) : null}
        </div>
        <CardDescription>
          Protect your account with an authenticator app and single-use recovery codes.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {status && !status.enabled && panel.kind === "idle" ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Use an authenticator app when signing in with your password or GitHub.
            </p>
            <Button type="button" disabled={submitting} onClick={startSetup}>
              {submitting ? <Loader2 className="animate-spin" /> : <KeyRound />}
              Set up two-factor authentication
            </Button>
          </div>
        ) : null}

        {panel.kind === "setup" || panel.kind === "replace" ? (
          <form onSubmit={submitAuthenticatorCode} noValidate className="space-y-5">
            {panel.kind === "setup" ? (
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <div className="shrink-0 self-center rounded-lg bg-white p-2.5 sm:self-start">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={panel.qr}
                    alt="Scan this QR code with your authenticator app"
                    className="size-44"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Scan the QR code in Google Authenticator, Authy, 1Password, or another authenticator app. You can also enter this key manually:
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="block min-w-0 flex-1 truncate rounded-md border bg-muted/40 px-3 py-2 font-mono text-xs">
                      {panel.manualKey}
                    </code>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(panel.manualKey)}
                    >
                      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Generating new recovery codes invalidates all previous codes. Enter a fresh code from your authenticator app to continue.
              </p>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="two-factor-setup-code">6-digit authenticator code</Label>
              <Input
                id="two-factor-setup-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? <Loader2 className="animate-spin" /> : null}
                {panel.kind === "setup" ? "Verify and enable" : "Generate new codes"}
              </Button>
              <Button type="button" variant="ghost" disabled={submitting} onClick={() => openPanel({ kind: "idle" })}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {panel.kind === "codes" ? (
          <div className="space-y-3">
            <h3 className="font-medium">Save your recovery codes</h3>
            <p className="text-sm text-muted-foreground">
              Store these codes somewhere safe before you leave. They are shown only once, and each code works once.
            </p>
            <pre className="select-all rounded-md border bg-muted/40 px-3 py-2 text-sm">
              {panel.recoveryCodes.join("\n")}
            </pre>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => copyToClipboard(panel.recoveryCodes.join("\n"))}>
                {copied ? <Check /> : <Copy />}
                {copied ? "Copied" : "Copy codes"}
              </Button>
              <Button type="button" onClick={() => openPanel({ kind: "idle" })}>Done</Button>
            </div>
          </div>
        ) : null}

        {status?.enabled && panel.kind === "idle" ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => openPanel({ kind: "replace" })}>
              Generate new recovery codes
            </Button>
            <Button type="button" variant="destructive" onClick={() => openPanel({ kind: "disable" })}>
              Disable two-factor authentication
            </Button>
          </div>
        ) : null}

        {status?.enabled && panel.kind === "disable" ? (
          <form onSubmit={submitDisable} noValidate className="space-y-4">
            {status.hasPassword ? (
              <div className="space-y-1.5">
                <Label htmlFor="two-factor-disable-password">Current password</Label>
                <Input
                  id="two-factor-disable-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="two-factor-disable-code">Authenticator or recovery code</Label>
              <Input
                id="two-factor-disable-code"
                autoCapitalize="none"
                spellCheck={false}
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="destructive" disabled={submitting}>
                {submitting ? <Loader2 className="animate-spin" /> : null}
                Disable two-factor authentication
              </Button>
              <Button type="button" variant="ghost" disabled={submitting} onClick={() => openPanel({ kind: "idle" })}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}
      </CardContent>
    </Card>
  );
}
