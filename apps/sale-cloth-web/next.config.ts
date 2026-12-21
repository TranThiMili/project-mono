import type { NextConfig } from "next";

// Địa chỉ của sale-beauty-web. Khi deploy, đặt biến môi trường BEAUTY_URL.
const BEAUTY_URL = process.env.BEAUTY_URL ?? "http://localhost:3001";

const nextConfig: NextConfig = {
  transpilePackages: ["@repo/ui"],
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [
      { source: "/beauty", destination: `${BEAUTY_URL}/beauty` },
      { source: "/beauty/:path+", destination: `${BEAUTY_URL}/beauty/:path+` },
    ];
  },
};

export default nextConfig;
