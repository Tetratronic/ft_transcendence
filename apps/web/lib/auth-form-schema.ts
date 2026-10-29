import * as z from "zod";

export type AuthMode = "login" | "register";

// Match the API DTOs: account creation is stricter than signing in.
export function createAuthSchema(mode: AuthMode) {
  return z.object({
    email: z
      .string()
      .trim()
      .pipe(z.email("Enter a valid email address.").max(320)),
    username:
      mode === "register"
        ? z
            .string()
            .trim()
            .min(3, "Username must contain at least 3 characters.")
            .max(32, "Username must contain at most 32 characters.")
            .regex(
              /^[a-zA-Z0-9_-]+$/,
              "Use letters, numbers, underscores, or hyphens.",
            )
        : z.string(),
    password: z
      .string()
      .min(
        mode === "register" ? 12 : 1,
        mode === "register"
          ? "Password must contain at least 12 characters."
          : "Enter your password.",
      )
      .max(128, "Password must contain at most 128 characters."),
  });
}

export type AuthValues = z.infer<ReturnType<typeof createAuthSchema>>;
