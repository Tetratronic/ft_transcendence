// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.CODESPACES ? "/tmp/next-cache" : ".next",
  images: {
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production", // dev only
    remotePatterns: [
      { protocol: "https", hostname: "example.com" },
      { protocol: "https", hostname: "flagcdn.com" },
      { protocol: "http", hostname: "localhost", port: "3001" },
    ],
  },
};

export default nextConfig;