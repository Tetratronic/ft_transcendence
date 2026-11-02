"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function TwoFactorPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <main className="dark grid min-h-dvh place-items-center bg-background p-6 text-foreground">
    <form className="w-full max-w-md space-y-5 rounded-xl border p-6" onSubmit={async (event) => {
      event.preventDefault(); setBusy(true); setError("");
      try {
        const result = backup ? await authClient.twoFactor.verifyBackupCode({ code }) : await authClient.twoFactor.verifyTotp({ code });
        if (result.error) { setError(result.error.message ?? "Invalid code."); return; }
        router.replace("/dashboard"); router.refresh();
      } catch { setError("Verification is unavailable. Try again."); }
      finally { setBusy(false); }
    }}>
      <h1 className="text-2xl font-semibold">Two-factor authentication</h1>
      <label htmlFor="code">{backup ? "Recovery code" : "Code from your authenticator"}</label>
      <Input id="code" autoComplete="one-time-code" inputMode={backup ? "text" : "numeric"} value={code} onChange={e => setCode(e.target.value)} required disabled={busy} />
      {error && <p role="alert">{error}</p>}
      <Button disabled={busy} type="submit">Verify</Button>
      <Button type="button" variant="ghost" disabled={busy} onClick={() => { setBackup(!backup); setCode(""); }}>{backup ? "Use authenticator" : "Use a recovery code"}</Button>
      <Link href="/login" className="block underline">Back to sign in</Link>
    </form>
  </main>;
}
