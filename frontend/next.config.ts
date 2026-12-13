import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const turbopack: NextConfig["turbopack"] = {
  rules: {
    "*.css": {
      loaders: ["@tailwindcss/turbopack"],
      as: "*.css",
    },
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    // `next dev` proxies API calls to the FastAPI backend on port 8000. No trailingSlash here:
    // it would also redirect /api/x to /api/x/, which FastAPI redirects back.
    return {
      turbopack,
      rewrites: async () => [{ source: "/api/:path*", destination: "http://localhost:8000/api/:path*" }],
    };
  }
  // Production is a static export that FastAPI serves. Cache Components and Partial Prefetching
  // are not supported with static export, so they stay off. trailingSlash writes /page/index.html,
  // which FastAPI's StaticFiles(html=True) serves for /page/.
  return { output: "export", trailingSlash: true, turbopack };
}
