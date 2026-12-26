import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite loads its own WASM files from node_modules, so Next.js must not bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],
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
