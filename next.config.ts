import type { NextConfig } from "next";

// Cache Components is off on purpose: every page depends on the signed-in user,
// so there is nothing to prerender or share between users.
const nextConfig: NextConfig = {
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
