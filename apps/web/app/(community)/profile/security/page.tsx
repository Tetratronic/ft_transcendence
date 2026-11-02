"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SecurityPage() {
  const { data: session, isPending, refetch } = authClient.useSession();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<{ totpURI: string; backupCodes: string[] } | null>(null);
  const [qr, setQr] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    if (setup) QRCode.toDataURL(setup.totpURI).then(url => { if (active) setQr(url); }).catch(() => { if (active) setMessage("QR code unavailable. Use the setup key below."); });
    return () => { active = false; };
  }, [setup]);
  async function act(action: "enable" | "verify" | "disable") {
    setBusy(true); setMessage("");
    try {
      if (action === "enable") {
        const { data, error } = await authClient.twoFactor.enable({ password: password || undefined });
        if (error) throw new Error(error.message);
        if (data && "totpURI" in data) setSetup({ totpURI: data.totpURI, backupCodes: data.backupCodes });
      } else {
        const { error } = action === "verify" ? await authClient.twoFactor.verifyTotp({ code }) : await authClient.twoFactor.disable({ password: password || undefined });
        if (error) throw new Error(error.message);
        setMessage(action === "verify" ? "Two-factor authentication enabled. Save your recovery codes before leaving." : "Two-factor authentication disabled.");
        if (action === "disable") setSetup(null);
        setPassword(""); setCode(""); refetch();
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to update security settings."); }
    finally { setBusy(false); }
  }
  if (isPending) return <p className="p-6">Loading security settings…</p>;
  if (!session) return <p className="p-6"><a href="/login">Sign in to manage security.</a></p>;
  const enabled = session.user.twoFactorEnabled;
  return <section className="mx-auto w-full max-w-xl space-y-5 p-6">
    <h1 className="text-2xl font-semibold">Two-factor authentication</h1>
    <p>{enabled ? "Enabled" : "Disabled"} · Protect password and GitHub sign-in with an authenticator app.</p>
    <label htmlFor="security-password" className="block">Current password (leave blank for a GitHub-only account)</label>
    <Input id="security-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} disabled={busy} />
    {setup && <div className="space-y-4">
      <p>Scan this code in your authenticator, then enter its six-digit code.</p>
      {qr && <img src={qr} width={240} height={240} alt="Authenticator setup QR code" />}
      <details><summary>Manual setup key</summary><code className="break-all">{new URL(setup.totpURI).searchParams.get("secret")}</code></details>
      <h2 className="font-semibold">Save these recovery codes somewhere safe</h2>
      <pre className="rounded border p-3">{setup.backupCodes.join("\n")}</pre>
      {!enabled && <><label htmlFor="setup-code">Authenticator code</label><Input id="setup-code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value)} /><Button disabled={busy || !code} onClick={() => act("verify")}>Confirm setup</Button></>}
    </div>}
    {!setup && !enabled && <Button disabled={busy} onClick={() => act("enable")}>Set up authenticator</Button>}
    {enabled && <Button variant="outline" disabled={busy} onClick={() => act("disable")}>Disable two-factor authentication</Button>}
    {message && <p role="status">{message}</p>}
  </section>;
}
