import path from "node:path";
import type { NextConfig } from "next";
import { securityHeaders } from "./lib/security-headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Security headers on every response (docs/security.md §6, lib/security-headers.ts).
  async headers() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseUrl) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL (needed for the Content Security Policy).");
    return [
      {
        source: "/:path*",
        headers: securityHeaders({ supabaseUrl, isDev: process.env.NODE_ENV === "development" }),
      },
    ];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Workspace packages ship TypeScript source.
  transpilePackages: ["@atll/types", "@atll/musicbrainz"],
  turbopack: {
    // Monorepo root, so workspace packages resolve.
    root: path.join(__dirname, "..", ".."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
