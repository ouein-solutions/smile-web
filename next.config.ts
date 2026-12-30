import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig = (phase: string): NextConfig => ({
  reactStrictMode: true,
  serverExternalPackages: ["exceljs"],
  images: {
    localPatterns: [
      { pathname: "/_next/static/media/**" },
      { pathname: "/images/**" },
      ...(phase === PHASE_DEVELOPMENT_SERVER ? [{ pathname: "/api/marketing-preview/**", search: "" }] : [])
    ]
  }
});

export default nextConfig;
