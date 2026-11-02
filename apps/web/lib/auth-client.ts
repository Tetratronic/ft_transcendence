"use client";
import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, twoFactorClient } from "better-auth/client/plugins";
import { API_URL } from "./api";

export const authClient = createAuthClient({
  baseURL: `${API_URL}/auth`,
  basePath: "/auth",
  plugins: [
    inferAdditionalFields({ user: { username: { type: "string", required: false } } }),
    twoFactorClient({ onTwoFactorRedirect: () => { window.location.assign("/two-factor"); } }),
  ],
});
