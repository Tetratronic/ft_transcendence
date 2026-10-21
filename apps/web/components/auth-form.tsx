// "use client";

// import Link from "next/link";
// import { useRouter } from "next/navigation";
// import { FormEvent, useState } from "react";
// import { BrandMark } from "@/components/app-shell";
// import { API_URL } from "@/lib/api";

// type AuthMode = "login" | "register";
// type AuthFormProps = { mode: AuthMode };

// export function AuthForm({ mode }: AuthFormProps) {
//   const router = useRouter();
//   const [error, setError] = useState<string | null>(null);
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const isRegister = mode === "register";

//   async function handleSubmit(event: FormEvent<HTMLFormElement>) {
//     event.preventDefault();
//     setError(null);
//     setIsSubmitting(true);
//     const formData = new FormData(event.currentTarget);
//     const payload = {
//       email: String(formData.get("email") ?? ""),
//       password: String(formData.get("password") ?? ""),
//       ...(isRegister ? { username: String(formData.get("username") ?? "") } : {}),
//     };

//     try {
//       const response = await fetch(`${API_URL}/auth/${isRegister ? "register" : "login"}`, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         credentials: "include",
//         body: JSON.stringify(payload),
//       });
//       if (!response.ok) {
//         const data: unknown = await response.json().catch(() => null);
//         const message = typeof data === "object" && data !== null && "message" in data
//           ? Array.isArray(data.message) ? data.message[0] : String(data.message)
//           : "Authentication failed. Check your details and try again.";
//         setError(message);
//         return;
//       }
//       router.replace("/dashboard");
//       router.refresh();
//     } catch {
//       setError("The authentication service is unavailable. Check that the API is running.");
//     } finally {
//       setIsSubmitting(false);
//     }
//   }

//   return (
//     <main className="site-grid grid min-h-[100dvh] lg:grid-cols-[.9fr_1.1fr]">
//       <section className="tech-frame relative hidden min-h-[100dvh] overflow-hidden border-r border-border lg:block">
//         <div
//           className="absolute inset-0 bg-cover bg-center saturate-[.65] contrast-[1.1]"
//           style={{ backgroundImage: "linear-gradient(180deg, rgba(214,91,96,.06), transparent 38%, rgba(9,9,11,.98) 100%), url('https://images.unsplash.com/photo-1510511459019-5dda7724fd87?auto=format&fit=crop&w=1800&q=88')" }}
//           role="img"
//           aria-label="Security engineer working at a computer in a low-light operations room"
//         />
//         <a href="https://unsplash.com" target="_blank" rel="noreferrer" className="absolute right-5 top-5 z-10 font-mono text-[9px] uppercase tracking-wider text-white/40 transition-colors hover:text-white/75">Photo · Unsplash</a>
//         <div className="absolute inset-x-0 bottom-0 z-10 p-12">
//           <p className="max-w-lg text-4xl font-semibold leading-tight tracking-[-.045em]">Research travels further when the community can respond.</p>
//           <p className="mt-4 max-w-md text-fg-secondary">Join discussions, publish write-ups, and meet your next CTF team.</p>
//         </div>
//       </section>

//       <section className="relative flex min-h-[100dvh] flex-col px-5 py-6 sm:px-10 lg:px-16">
//         <div className="flex items-center justify-between">
//           <BrandMark />
//           <Link href={isRegister ? "/login" : "/register"} className="button-quiet text-sm">
//             {isRegister ? "Sign in" : "Create account"}
//           </Link>
//         </div>

//         <div className="page-enter my-auto w-full max-w-md self-center py-12">
//           <p className="mono-label">Secure access</p>
//           <h1 className="mt-3 text-4xl font-semibold tracking-[-.045em]">{isRegister ? "Join the network" : "Welcome back"}</h1>
//           <p className="mt-3 text-fg-secondary">{isRegister ? "Create your identity and start contributing." : "Sign in to continue to your community feed."}</p>

//           <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
//             {isRegister && <div className="field"><label htmlFor="username">Username</label><input required id="username" name="username" autoComplete="username" minLength={3} maxLength={32} pattern="[a-zA-Z0-9_-]+" placeholder="packet_smith" /><p className="field-help">3-32 letters, numbers, underscores, or hyphens.</p></div>}
//             <div className="field"><label htmlFor="email">Email address</label><input required id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" /></div>
//             <div className="field"><label htmlFor="password">Password</label><input required id="password" name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 12 : 1} placeholder={isRegister ? "12 characters minimum" : "Enter your password"} /></div>
//             {error && <p role="alert" className="border border-accent bg-danger-soft px-3 py-2 text-sm text-[#ffc6c2]">{error}</p>}
//             <button type="submit" disabled={isSubmitting} className="button-primary w-full">{isSubmitting ? "Please wait" : isRegister ? "Create account" : "Sign in"}</button>
//           </form>

//           <div className="my-6 flex items-center gap-3 text-fg-muted" aria-hidden="true"><div className="h-px flex-1 bg-border" /><span className="font-mono text-[10px] uppercase">or</span><div className="h-px flex-1 bg-border" /></div>
//           <a href={`${API_URL}/auth/github`} className="button-secondary w-full">Continue with GitHub</a>
//           <p className="mt-7 text-center text-sm text-fg-muted">{isRegister ? "Already have an account?" : "New to Transcendence?"} <Link className="font-semibold text-accent hover:text-accent-strong" href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create one"}</Link></p>
//         </div>
//       </section>
//     </main>
//   );
// }



"use client"

import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group"

import { EyeIcon, EyeOffIcon } from "lucide-react"

const formSchema = z.object({
  email: z
    .email()
    .min(5, "Bug title must be at least 5 characters."),
  password: z
    .string()
    .min(12, "Description must be at least 12 characters.")
    .max(128, "Description must be at most 100 characters."),
})


export function AuthForm() {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  })

  const [showPassword, setShowPassword] = React.useState(false);

  function onSubmit(data: z.infer<typeof formSchema>) {
    toast("You submitted the following values:", {
      description: (
        <pre className="mt-2 w-[320px] overflow-x-auto rounded-md bg-code p-4 text-code-foreground">
          <code>{JSON.stringify(data, null, 2)}</code>
        </pre>
      ),
      position: "bottom-right",
      classNames: {
        content: "flex flex-col gap-2",
      },
      style: {
        "--border-radius": "calc(var(--radius)  + 4px)",
      } as React.CSSProperties,
    })
  }

  async function onSubmit(data: z.infer<typeof formSchema>) {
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
    <Card className="w-full sm:max-w-md">
      <CardHeader>
        <CardTitle>Bug Report</CardTitle>
        <CardDescription>
          Help us improve by reporting bugs you encounter.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form id="form-rhf-demo" onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="form-rhf-demo-title">
                    E-mail
                  </FieldLabel>
                  <Input
                    {...field}
                    id="form-rhf-demo-title"
                    aria-invalid={fieldState.invalid}
                    placeholder="Your e-mail address"
                    autoComplete="off"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="password"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="form-rhf-demo-description">
                    Password
                  </FieldLabel>
                  <div className="relative">
                    <Input
                      {...field}
                      type={showPassword ? "text" : "password"}
                      id="form-rhf-demo-title"
                      aria-invalid={fieldState.invalid}
                      autoComplete="off"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(prev => !prev)}
                    >
                      {showPassword ? (
                        <EyeOffIcon className="h-4 w-4 text-muted-foreground"/>
                        ) : ( <EyeIcon className="h-4 w-4 text-muted-foreground" /> )}
                    </Button>
                  </div>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter>
        <Field orientation="horizontal">
          <Button type="button" variant="outline" onClick={() => form.reset()}>
            Reset
          </Button>
          <Button type="submit" form="form-rhf-demo">
            Submit
          </Button>
        </Field>
      </CardFooter>
    </Card>
  )
}
