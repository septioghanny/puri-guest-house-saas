import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  outputFileTracingExcludes: {
    "*": [
      "node_modules/@cloudflare/workerd*/**",
      "node_modules/wrangler/**",
      "node_modules/prisma/**",
      "node_modules/@prisma/engines/**",
      "node_modules/esbuild/**",
      "node_modules/@esbuild/**",
      "src/generated/prisma/query_engine-*.node",
      "public/images/**",
    ],
  },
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
