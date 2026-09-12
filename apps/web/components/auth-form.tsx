"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { BrandMark } from "@/components/app-shell";

type AuthMode = "login" | "register";
type AuthFormProps = { mode: AuthMode };
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const payload = {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      ...(isRegister ? { username: String(formData.get("username") ?? "") } : {}),
    };

    try {
      const response = await fetch(`${API_URL}/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data: unknown = await response.json().catch(() => null);
        const message = typeof data === "object" && data !== null && "message" in data
          ? Array.isArray(data.message) ? data.message[0] : String(data.message)
          : "Authentication failed. Check your details and try again.";
        setError(message);
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("The authentication service is unavailable. Check that the API is running.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="site-grid grid min-h-[100dvh] lg:grid-cols-[.9fr_1.1fr]">
      <section className="tech-frame relative hidden min-h-[100dvh] overflow-hidden border-r border-border lg:block">
        <div
          className="absolute inset-0 bg-cover bg-center saturate-[.65] contrast-[1.1]"
          style={{ backgroundImage: "linear-gradient(180deg, rgba(214,91,96,.06), transparent 38%, rgba(9,9,11,.98) 100%), url('https://images.unsplash.com/photo-1510511459019-5dda7724fd87?auto=format&fit=crop&w=1800&q=88')" }}
          role="img"
          aria-label="Security engineer working at a computer in a low-light operations room"
        />
        <a href="https://unsplash.com" target="_blank" rel="noreferrer" className="absolute right-5 top-5 z-10 font-mono text-[9px] uppercase tracking-wider text-white/40 transition-colors hover:text-white/75">Photo · Unsplash</a>
        <div className="absolute inset-x-0 bottom-0 z-10 p-12">
          <p className="max-w-lg text-4xl font-semibold leading-tight tracking-[-.045em]">Research travels further when the community can respond.</p>
          <p className="mt-4 max-w-md text-fg-secondary">Join discussions, publish write-ups, and meet your next CTF team.</p>
        </div>
      </section>

      <section className="relative flex min-h-[100dvh] flex-col px-5 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <BrandMark />
          <Link href={isRegister ? "/login" : "/register"} className="button-quiet text-sm">
            {isRegister ? "Sign in" : "Create account"}
          </Link>
        </div>

        <div className="page-enter my-auto w-full max-w-md self-center py-12">
          <p className="mono-label">Secure access</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-.045em]">{isRegister ? "Join the network" : "Welcome back"}</h1>
          <p className="mt-3 text-fg-secondary">{isRegister ? "Create your identity and start contributing." : "Sign in to continue to your community feed."}</p>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            {isRegister && <div className="field"><label htmlFor="username">Username</label><input required id="username" name="username" autoComplete="username" minLength={3} maxLength={32} pattern="[a-zA-Z0-9_-]+" placeholder="packet_smith" /><p className="field-help">3-32 letters, numbers, underscores, or hyphens.</p></div>}
            <div className="field"><label htmlFor="email">Email address</label><input required id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" /></div>
            <div className="field"><label htmlFor="password">Password</label><input required id="password" name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 12 : 1} placeholder={isRegister ? "12 characters minimum" : "Enter your password"} /></div>
            {error && <p role="alert" className="border border-accent bg-danger-soft px-3 py-2 text-sm text-[#ffc6c2]">{error}</p>}
            <button type="submit" disabled={isSubmitting} className="button-primary w-full">{isSubmitting ? "Please wait" : isRegister ? "Create account" : "Sign in"}</button>
          </form>

          <div className="my-6 flex items-center gap-3 text-fg-muted" aria-hidden="true"><div className="h-px flex-1 bg-border" /><span className="font-mono text-[10px] uppercase">or</span><div className="h-px flex-1 bg-border" /></div>
          <a href={`${API_URL}/auth/github`} className="button-secondary w-full">Continue with GitHub</a>
          <p className="mt-7 text-center text-sm text-fg-muted">{isRegister ? "Already have an account?" : "New to Transcendence?"} <Link className="font-semibold text-accent hover:text-accent-strong" href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create one"}</Link></p>
        </div>
      </section>
    </main>
  );
}
