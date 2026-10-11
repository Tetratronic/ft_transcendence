// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.CODESPACES ? "/tmp/next-cache" : ".next",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "example.com" },
      { protocol: "https", hostname: "flagcdn.com" },
      { protocol: "http", hostname: "localhost", port: "3001" },
      // API behind the Docker reverse proxy (see compose.yaml / infra/nginx)
      { protocol: "https", hostname: "localhost", port: "8443", pathname: "/api/**" },
    ],
  },
};

export default nextConfig;
