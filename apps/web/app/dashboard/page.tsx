"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type User = {
  username: string;
  email: string | null;
  userId: string;
  twoFactorEnabled: boolean;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/auth/me`, { credentials: "include"})
      .then((response) => {
        if (!response.ok) throw new Error("Unauthenticated");
        return response.json() as Promise<User>;
      })
      .then(setUser)
      .catch(() => router.replace("/login"));
  }, [router]);

  async function logout() {
    await fetch(`${API_URL}/auth/logout`, { method: "POST", credentials: "include" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <main className="cyber-grid flex min-h-screen items-center justify-center bg-black p-5 text-white">
      <section className="w-full max-w-xl border border-white/50 bg-black p-6 shadow-[8px_8px_0_0_rgba(255,255,255,0.18)] sm:p-8">
        <p className="font-mono text-xs tracking-[0.24em] text-white/60">FT_TRANSCENDENCE // SESSION ACTIVE</p>
        <h1 className="mt-3 text-3xl font-semibold">Welcome, {user?.username ?? "operator"}.</h1>
        <div className="mt-8 space-y-3 border-y border-white/30 py-5 font-mono text-xs text-white/70">
          <p>IDENTITY: {user?.email ?? "GitHub identity"}</p>
          <p>2FA: {user?.twoFactorEnabled ? "ENABLED" : "NOT CONFIGURED"}</p>
          <p>this user id  {user?.userId}</p>
        </div>
        <button
          onClick={logout}
          className="mt-8 border border-white bg-white px-4 py-3 font-mono text-sm font-semibold tracking-wider text-black transition hover:bg-black hover:text-white"
        >
          TERMINATE SESSION
          <br />
        </button>
        <div className=" flex  py-5 top-5" >

          <a href="/profile/">Profile page</a>
        </div>
      </section>
    </main>
  );
}
