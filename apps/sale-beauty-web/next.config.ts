import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Mọi trang và file tĩnh nằm dưới /beauty để sale-cloth-web rewrite được mà không trùng /_next
  basePath: "/beauty",
  transpilePackages: ["@repo/ui"],
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
