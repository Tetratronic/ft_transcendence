"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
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

type TwoFactorStatus = {
  enabled: boolean;
  hasPassword: boolean;
  recoveryCodesRemaining: number;
};
type SetupPayload = { qr: string; manualKey: string };
type RecoveryCodesPayload = { recoveryCodes?: string[] };
type PanelMode = "idle" | "setup" | "recovery-codes" | "regenerate" | "disable";

const WHITESPACE_REGEX = /\s+/g;
const RECOVERY_STRIP_REGEX = /[\s-]+/g;
const TOTP_CODE_REGEX = /^\d{6}$/;
const RECOVERY_CODE_REGEX = /^[2-9A-HJKMNP-Z]{10}$/;

async function fetchTwoFactorStatus(signal?: AbortSignal): Promise<TwoFactorStatus> {
  const res = await apiFetch("/auth/2fa/status", { signal });
  if (!res.ok) throw new Error("Could not load two-factor authentication status.");
  return (await res.json()) as TwoFactorStatus;
}

function extractRecoveryCodes(body: unknown): string[] {
  if (typeof body !== "object" || body === null || !("recoveryCodes" in body)) {
    return [];
  }
  const { recoveryCodes } = body as RecoveryCodesPayload;
  return Array.isArray(recoveryCodes)
    ? recoveryCodes.filter((item): item is string => typeof item === "string")
    : [];
}

export function TwoFactorSettings() {
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [panel, setPanel] = useState<PanelMode>("idle");
  const [setupData, setSetupData] = useState<SetupPayload | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [useRecoveryForDisable, setUseRecoveryForDisable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState<"key" | "codes" | null>(null);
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
    setRecoveryCodes([]);
    setCode("");
    setPassword("");
    setUseRecoveryForDisable(false);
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
      const codes = extractRecoveryCodes(body);
      setSetupData(null);
      setCode("");
      setPassword("");
      setStatus(await fetchTwoFactorStatus());
      if (codes.length > 0) {
        setRecoveryCodes(codes);
        setPanel("recovery-codes");
        toast.success("Two-factor authentication enabled. Save your recovery codes.");
      } else {
        resetPanel();
        toast.success("Two-factor authentication enabled.");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not enable two-factor authentication.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function submitRegenerate(e: React.FormEvent) {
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
      const res = await apiFetch("/auth/2fa/recovery-codes/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) throw new Error(extractApiMessage(body, "Could not regenerate recovery codes."));
      const codes = extractRecoveryCodes(body);
      setCode("");
      setPassword("");
      setStatus(await fetchTwoFactorStatus());
      setRecoveryCodes(codes);
      setPanel("recovery-codes");
      toast.success("New recovery codes generated. Save them in a safe place.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not regenerate recovery codes.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function submitDisable(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (status?.hasPassword && password.length === 0) {
      setError("Enter your current password.");
      return;
    }

    const normalized = useRecoveryForDisable
      ? code.replace(RECOVERY_STRIP_REGEX, "").toUpperCase()
      : code.replace(WHITESPACE_REGEX, "");

    if (useRecoveryForDisable) {
      if (!RECOVERY_CODE_REGEX.test(normalized)) {
        setError("Enter a valid 10-character recovery code (e.g. XXXXX-XXXXX).");
        return;
      }
    } else if (!TOTP_CODE_REGEX.test(normalized)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = status?.hasPassword
        ? { password, code: normalized }
        : { code: normalized };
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

  async function copyToClipboard(text: string, target: "key" | "codes") {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      toast.success(
        target === "codes" ? "Recovery codes copied to clipboard." : "Copied to clipboard.",
      );
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedTarget(null), 2000);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  }

  function downloadRecoveryCodes(codes: string[]) {
    const content = [
      "Ring Zero - Two-Factor Authentication Recovery Codes",
      "Each code can only be used once. Keep these in a safe place.",
      "",
      ...codes,
      "",
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ring-zero-recovery-codes.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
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
          Require a 6-digit code from an authenticator app when you sign in, with single-use recovery codes as backup.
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
                    onClick={() => copyToClipboard(setupData.manualKey, "key")}
                  >
                    {copiedTarget === "key" ? <Check className="size-4" /> : <Copy className="size-4" />}
                    {copiedTarget === "key" ? "Copied" : "Copy"}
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

        {panel === "recovery-codes" && recoveryCodes.length > 0 ? (
          <div className="space-y-4">
            <Alert>
              <AlertDescription>
                Save these recovery codes in a safe place. Each code can only be used once if you lose access to your authenticator app, and you will not be able to view them again.
              </AlertDescription>
            </Alert>
            <div
              className="grid grid-cols-1 gap-2 rounded-lg border bg-muted/40 p-4 sm:grid-cols-2"
              aria-label="Recovery codes"
            >
              {recoveryCodes.map((recoveryCode) => (
                <code
                  key={recoveryCode}
                  className="rounded-md border bg-background px-3 py-2 text-center font-mono text-sm tracking-wider select-all"
                >
                  {recoveryCode}
                </code>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => copyToClipboard(recoveryCodes.join("\n"), "codes")}
              >
                {copiedTarget === "codes" ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copiedTarget === "codes" ? "Copied all" : "Copy all"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => downloadRecoveryCodes(recoveryCodes)}
              >
                <Download className="size-4" />
                Download (.txt)
              </Button>
              <Button type="button" onClick={resetPanel}>
                I&apos;ve saved these codes
              </Button>
            </div>
          </div>
        ) : null}

        {status?.enabled && panel === "idle" ? (
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">
                Two-factor authentication is enabled on your account.
              </p>
              {status.recoveryCodesRemaining === 0 ? (
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  You have no recovery codes remaining. Generate new codes so you do not get locked out if you lose your authenticator app.
                </p>
              ) : status.recoveryCodesRemaining <= 2 ? (
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  Only {status.recoveryCodesRemaining} recovery{" "}
                  {status.recoveryCodesRemaining === 1 ? "code" : "codes"} remaining. Consider regenerating a fresh set.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {status.recoveryCodesRemaining} recovery{" "}
                  {status.recoveryCodesRemaining === 1 ? "code" : "codes"} remaining.
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setError(null);
                  setCode("");
                  setPassword("");
                  setPanel("regenerate");
                }}
              >
                <RefreshCw className="size-4" />
                {status.recoveryCodesRemaining === 0
                  ? "Generate recovery codes"
                  : "Regenerate recovery codes"}
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  setError(null);
                  setCode("");
                  setPassword("");
                  setUseRecoveryForDisable(false);
                  setPanel("disable");
                }}
              >
                Disable two-factor authentication
              </Button>
            </div>
          </div>
        ) : null}

        {status?.enabled && panel === "regenerate" ? (
          <form onSubmit={submitRegenerate} noValidate className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {status.recoveryCodesRemaining > 0
                ? "Generating new recovery codes will immediately invalidate your existing unused codes. "
                : ""}
              {status.hasPassword
                ? "Enter your password and 6-digit authenticator code to continue."
                : "Enter your 6-digit authenticator code to continue."}
            </p>
            {status.hasPassword ? (
              <div className="space-y-1.5">
                <Label htmlFor="two-factor-regenerate-password">Current password</Label>
                <Input
                  id="two-factor-regenerate-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="two-factor-regenerate-code">6-digit authenticator code</Label>
              <Input
                id="two-factor-regenerate-code"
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
                {submitting ? <Loader2 className="animate-spin" /> : <RefreshCw className="size-4" />}
                {status.recoveryCodesRemaining === 0
                  ? "Generate recovery codes"
                  : "Regenerate recovery codes"}
              </Button>
              <Button type="button" variant="ghost" disabled={submitting} onClick={resetPanel}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {status?.enabled && panel === "disable" ? (
          <form onSubmit={submitDisable} noValidate className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {status.hasPassword
                ? useRecoveryForDisable
                  ? "Enter your password and a recovery code to disable two-factor authentication."
                  : "Enter your password and authenticator code to disable two-factor authentication."
                : useRecoveryForDisable
                  ? "Enter a recovery code to disable two-factor authentication."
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="two-factor-disable-code">
                  {useRecoveryForDisable ? "Recovery code" : "6-digit authenticator code"}
                </Label>
                {status.recoveryCodesRemaining > 0 ? (
                  <button
                    type="button"
                    disabled={submitting}
                    className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                    onClick={() => {
                      setUseRecoveryForDisable((prev) => !prev);
                      setCode("");
                      setError(null);
                    }}
                  >
                    {useRecoveryForDisable
                      ? "Use authenticator code instead"
                      : "Use recovery code instead"}
                  </button>
                ) : null}
              </div>
              <Input
                id="two-factor-disable-code"
                inputMode={useRecoveryForDisable ? "text" : "numeric"}
                autoComplete={useRecoveryForDisable ? "off" : "one-time-code"}
                spellCheck={useRecoveryForDisable ? false : undefined}
                placeholder={useRecoveryForDisable ? "XXXXX-XXXXX" : "123456"}
                className={useRecoveryForDisable ? "font-mono uppercase tracking-wider" : undefined}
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
