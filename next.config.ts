import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Chrome opens this dev server at 127.0.0.1. Next only allowlists
  // localhost unless this host is included, and a blocked HMR socket
  // prevents the page from hydrating.
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: {
    position: "bottom-right",
  },
  experimental: {
    // Next 16.2 keeps the Turbopack persistent cache in memory and never
    // evicts it. A warm cache grew until the dev server hit V8's heap limit.
    turbopackFileSystemCacheForDev: false,
    viewTransition: true,
  },
};

export default nextConfig;
