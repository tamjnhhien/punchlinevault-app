import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel does its own packaging; everywhere else we ship the self-contained server.
  output: process.env.VERCEL ? undefined : "standalone",
  poweredByHeader: false,
  // Nothing uses next/image, so the Docker image can leave out sharp's native binaries.
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
