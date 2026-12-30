import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["exceljs"],
  images: {
    localPatterns: [
      { pathname: "/_next/static/media/**" },
      { pathname: "/images/**" }
    ]
  }
};

export default nextConfig;
