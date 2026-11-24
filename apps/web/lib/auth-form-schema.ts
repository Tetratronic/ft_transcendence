import * as z from "zod";

export type AuthMode = "login" | "register";

const emailField = z
  .string()
  .trim()
  .pipe(z.email("Enter a valid email address.").max(320));

const loginSchema = z.object({
  email: emailField,
  username: z.string(),
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(128, "Password must contain at most 128 characters."),
  confirmPassword: z.string(),
});

const registerSchema = z
  .object({
    email: emailField,
    username: z
      .string()
      .trim()
      .min(3, "Username must contain at least 3 characters.")
      .max(32, "Username must contain at most 32 characters.")
      .regex(/^[a-zA-Z0-9_-]+$/, "Use letters, numbers, underscores, or hyphens."),
    password: z
      .string()
      .min(12, "Password must contain at least 12 characters.")
      .max(128, "Password must contain at most 128 characters."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .superRefine((values, ctx) => {
    if (values.confirmPassword.length > 0 && values.password !== values.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }
  });

// Match the API DTOs because account creation is stricter than signing in.
export function createAuthSchema(mode: AuthMode) {
  return mode === "register" ? registerSchema : loginSchema;
}

export type AuthValues = z.infer<typeof loginSchema>;
