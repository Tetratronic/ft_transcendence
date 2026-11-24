"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, KeyRound, Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";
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

type TwoFactorStatus = { enabled: boolean; hasPassword: boolean };
type SetupPayload = { qr: string; manualKey: string };
type PanelMode = "idle" | "setup" | "disable";

const WHITESPACE_REGEX = /\s+/g;
const TOTP_CODE_REGEX = /^\d{6}$/;

async function fetchTwoFactorStatus(signal?: AbortSignal): Promise<TwoFactorStatus> {
  const res = await apiFetch("/auth/2fa/status", { signal });
  if (!res.ok) throw new Error("Could not load two-factor authentication status.");
  return (await res.json()) as TwoFactorStatus;
}

export function TwoFactorSettings() {
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [panel, setPanel] = useState<PanelMode>("idle");
  const [setupData, setSetupData] = useState<SetupPayload | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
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

  function resetPanel() {
    setPanel("idle");
    setSetupData(null);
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
      setSetupData(body as SetupPayload);
      setCode("");
      setPanel("setup");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not start two-factor authentication setup.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function submitEnable(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = code.replace(WHITESPACE_REGEX, "");
    if (!TOTP_CODE_REGEX.test(trimmed)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch("/auth/2fa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) throw new Error(extractApiMessage(body, "Invalid authenticator code."));
      resetPanel();
      setStatus(await fetchTwoFactorStatus());
      toast.success("Two-factor authentication enabled.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not enable two-factor authentication.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function submitDisable(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = code.replace(WHITESPACE_REGEX, "");
    if (status?.hasPassword && password.length === 0) {
      setError("Enter your current password.");
      return;
    }
    if (!TOTP_CODE_REGEX.test(trimmed)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = status?.hasPassword ? { password, code: trimmed } : { code: trimmed };
      const res = await apiFetch("/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) throw new Error(extractApiMessage(body, "Could not disable two-factor authentication."));
      resetPanel();
      setStatus(await fetchTwoFactorStatus());
      toast.success("Two-factor authentication disabled.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not disable two-factor authentication.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function copyManualKey(manualKey: string) {
    try {
      await navigator.clipboard.writeText(manualKey);
      setCopiedKey(true);
      toast.success("Copied to clipboard.");
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedKey(false), 2000);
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
          Require a 6-digit code from an authenticator app when you sign in.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {status && !status.enabled && panel === "idle" ? (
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

        {panel === "setup" && setupData ? (
          <form onSubmit={submitEnable} noValidate className="space-y-5">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="shrink-0 self-center rounded-lg bg-white p-2.5 sm:self-start">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={setupData.qr}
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
                    {setupData.manualKey}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyManualKey(setupData.manualKey)}
                  >
                    {copiedKey ? <Check className="size-4" /> : <Copy className="size-4" />}
                    {copiedKey ? "Copied" : "Copy"}
                  </Button>
                </div>
                <div className="space-y-1.5 pt-1">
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
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? <Loader2 className="animate-spin" /> : null}
                Verify and enable
              </Button>
              <Button type="button" variant="ghost" disabled={submitting} onClick={resetPanel}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {status?.enabled && panel === "idle" ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Two-factor authentication is enabled on your account.
            </p>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setError(null);
                setCode("");
                setPassword("");
                setPanel("disable");
              }}
            >
              Disable two-factor authentication
            </Button>
          </div>
        ) : null}

        {status?.enabled && panel === "disable" ? (
          <form onSubmit={submitDisable} noValidate className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {status.hasPassword
                ? "Enter your password and authenticator code to disable two-factor authentication."
                : "Enter your authenticator code to disable two-factor authentication."}
            </p>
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
              <Label htmlFor="two-factor-disable-code">6-digit authenticator code</Label>
              <Input
                id="two-factor-disable-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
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
              <Button type="button" variant="ghost" disabled={submitting} onClick={resetPanel}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}
      </CardContent>
    </Card>
  );
}
