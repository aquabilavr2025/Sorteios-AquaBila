import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the local data test server separate from a running default dev server.
  distDir: process.env.NODE_ENV === "development" && process.env.AQUABILA_DEV_DATA_FILE
    ? ".next-local" : ".next",
  reactStrictMode: true,
  devIndicators: false,
};

export default nextConfig;
