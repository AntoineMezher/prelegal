import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: FastAPI serves the built out/ folder. Cache Components and Partial
  // Prefetching are not supported with static export, so they stay off.
  output: "export",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
