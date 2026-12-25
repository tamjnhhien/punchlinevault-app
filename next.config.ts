import type { NextConfig } from "next";

const shared: NextConfig = {
  poweredByHeader: false,
  // Nothing uses next/image, so the Docker image can leave out sharp's native binaries.
  images: { unoptimized: true },
};
const cssRules = { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } };

const app: NextConfig = {
  ...shared,
  // Vercel does its own packaging; everywhere else we ship the self-contained server.
  output: process.env.VERCEL ? undefined : "standalone",
  turbopack: { rules: cssRules },
};

/**
 * The GitHub Pages demo (`npm run build:pages`). It uses the same components, but routes
 * come from *.demo.tsx files, and server calls are answered from the browser's storage.
 */
const basePath = process.env.PAGES_BASE_PATH ?? "/punchlinevault-app";
const pagesDemo: NextConfig = {
  ...shared,
  output: "export",
  basePath,
  trailingSlash: true,
  pageExtensions: ["demo.tsx"],
  env: { NEXT_PUBLIC_DEMO: "1", NEXT_PUBLIC_BASE_PATH: basePath },
  // `npm run typecheck` covers these files; here, types for the full app's routes are missing.
  typescript: { ignoreBuildErrors: true },
  turbopack: {
    rules: cssRules,
    resolveAlias: {
      "@/server/actions": "./src/demo/actions.ts",
      "@/lib/api": "./src/demo/api.ts",
    },
  },
};

export default process.env.BUILD_TARGET === "pages" ? pagesDemo : app;
