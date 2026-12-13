import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api-android/v1/:path*",
        destination: "/api-android/:path*",
      },
    ];
  },
};

export default nextConfig;
