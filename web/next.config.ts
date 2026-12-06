import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["9467-103-133-202-64.ngrok-free.app"],
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [{
      source: "/assets/demo-catalog/:product/:variant(standard|alternate).usdz",
      headers: [{ key: "Content-Type", value: "model/vnd.usdz+zip" }],
    }];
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
