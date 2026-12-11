import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // LEARN: Server Action request bodies are capped at 1 MB by default. Image
    // uploads travel inside the action request, so raise the cap a little above
    // our own 5 MB per-file check (MAX_IMAGE_BYTES). `allowedOrigins` (not
    // needed here) lists extra hosts allowed to call actions behind a proxy.
    serverActions: { bodySizeLimit: "6mb" },
  },
  cacheComponents: true,
  partialPrefetching: true,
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
