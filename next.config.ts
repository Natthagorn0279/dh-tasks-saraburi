import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["mssql", "tedious"],
  // File uploads travel inside server actions: 50 MB per file, 100 MB per submit, plus form overhead.
  experimental: { serverActions: { bodySizeLimit: "110mb" } },
  // basePath is fixed at build time; leave NEXT_PUBLIC_BASE_PATH empty to serve at "/"
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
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
