import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export function PasswordRecoveryFrame({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <main className="dark relative isolate flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-4 py-10 text-foreground">
      <Image src="/images/m.jpg" alt="" fill priority sizes="100vw" className="pointer-events-none -z-10 object-cover opacity-50" />
      <Link href="/" className="font-mono text-md">ft_transcendence</Link>
      <Card className="w-full max-w-md border-primary/10 bg-card/45 backdrop-blur-xl">
        <CardHeader>
          <CardTitle><h1>{title}</h1></CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
        <CardFooter className="justify-center border-primary/50 bg-card/15">
          <Link href="/login" className="text-sm font-medium underline underline-offset-4">Back to sign in</Link>
        </CardFooter>
      </Card>
    </main>
  );
}
