import * as z from "zod";

export type AuthMode = "login" | "register";

// Match the API DTOs: account creation is stricter than signing in.
export function createAuthSchema(mode: AuthMode) {
  const isRegister = mode === "register";
  return z
    .object({
      email: z
        .string()
        .trim()
        .pipe(z.email("Enter a valid email address.").max(320)),
      username: isRegister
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
          isRegister ? 12 : 1,
          isRegister
            ? "Password must contain at least 12 characters."
            : "Enter your password.",
        )
        .max(128, "Password must contain at most 128 characters."),
      confirmPassword: isRegister
        ? z.string().min(1, "Confirm your password.")
        : z.string(),
    })
    .superRefine((values, ctx) => {
      if (
        isRegister &&
        values.confirmPassword.length > 0 &&
        values.password !== values.confirmPassword
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["confirmPassword"],
          message: "Passwords do not match.",
        });
      }
    });
}

export type AuthValues = z.infer<ReturnType<typeof createAuthSchema>>;
