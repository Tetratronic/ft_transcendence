"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type AuthMode = "login" | "register";

type AuthFormProps = {
  mode: AuthMode;
};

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
        const message =
          typeof data === "object" && data !== null && "message" in data
            ? Array.isArray(data.message)
              ? data.message[0]
              : String(data.message)
            : "Authentication failed. Check your details and try again.";
        setError(message);
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("The authentication service is unavailable. Is the API running?");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="cyber-grid flex min-h-screen items-center justify-center bg-black px-5 py-10 text-white">
      <section className="w-full max-w-md border border-white/50 bg-black p-6 shadow-[8px_8px_0_0_rgba(255,255,255,0.18)] sm:p-8">
        <div className="mb-8 flex items-start justify-between border-b border-white/30 pb-5">
          <div>
            <p className="font-mono text-xs tracking-[0.24em] text-white/60">FT_TRANSCENDENCE</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              {isRegister ? "Create identity" : "Authenticate"}
            </h1>
          </div>
          <div aria-hidden="true" className="border border-white px-2 py-1 font-mono text-[10px] tracking-widest">
            SECURE
          </div>
        </div>

        <p className="mb-6 font-mono text-xs leading-5 text-white/60">
          {isRegister
            ? "Initialize a local account. Passwords are stored as encrypted hashes."
            : "Enter your credentials to access the terminal."}
        </p>

        <form className="space-y-5" onSubmit={handleSubmit}>
          {isRegister && (
            <label className="block">
              <span className="mb-2 block font-mono text-xs tracking-wider text-white/80">USERNAME</span>
              <input
                required
                name="username"
                autoComplete="username"
                minLength={3}
                maxLength={32}
                pattern="[a-zA-Z0-9_-]+"
                className="w-full border border-white/45 bg-black px-3 py-3 font-mono text-sm outline-none transition focus:border-white focus:ring-1 focus:ring-white"
                placeholder="operator_01"
              />
            </label>
          )}

          <label className="block">
            <span className="mb-2 block font-mono text-xs tracking-wider text-white/80">EMAIL</span>
            <input
              required
              name="email"
              type="email"
              autoComplete="email"
              className="w-full border border-white/45 bg-black px-3 py-3 font-mono text-sm outline-none transition focus:border-white focus:ring-1 focus:ring-white"
              placeholder="you@example.com"
            />
          </label>

          <label className="block">
            <span className="mb-2 block font-mono text-xs tracking-wider text-white/80">PASSWORD</span>
            <input
              required
              name="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={isRegister ? 12 : 1}
              className="w-full border border-white/45 bg-black px-3 py-3 font-mono text-sm outline-none transition focus:border-white focus:ring-1 focus:ring-white"
              placeholder={isRegister ? "12 characters minimum" : "••••••••••••"}
            />
          </label>

          {error && (
            <p role="alert" className="border-l-2 border-white bg-white/10 px-3 py-2 font-mono text-xs leading-5">
              ERROR // {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full border border-white bg-white px-4 py-3 font-mono text-sm font-semibold tracking-wider text-black transition hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "PROCESSING..." : isRegister ? "CREATE ACCOUNT" : "SIGN IN"}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-white/40" aria-hidden="true">
          <div className="h-px flex-1 bg-current" />
          <span className="font-mono text-[10px]">OR</span>
          <div className="h-px flex-1 bg-current" />
        </div>

        <a
          href={`${API_URL}/auth/github`}
          className="flex w-full items-center justify-center gap-2 border border-white/50 px-4 py-3 font-mono text-sm tracking-wider transition hover:border-white hover:bg-white/10"
        >
          <span aria-hidden="true">◈</span>
          CONTINUE WITH GITHUB
        </a>

        <p className="mt-7 border-t border-white/20 pt-5 text-center font-mono text-xs text-white/60">
          {isRegister ? "Already have access?" : "New operator?"}{" "}
          <Link className="text-white underline underline-offset-4 hover:no-underline" href={isRegister ? "/login" : "/register"}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>
    </main>
  );
}
