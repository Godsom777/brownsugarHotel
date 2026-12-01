import type { NextConfig } from "next";
import { getServerEnv } from "./src/lib/env/server";
import { getStaticSecurityHeaders } from "./src/lib/security/headers";

// Fail fast at build/startup if required environment variables are missing or invalid.
getServerEnv();

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    qualities: [70, 75, 90],
  },
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    root: import.meta.dirname,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: getStaticSecurityHeaders(isDev),
      },
    ];
  },
};

export default nextConfig;
