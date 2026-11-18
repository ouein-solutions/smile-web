import { NextRequest, NextResponse } from "next/server";
import { requireOpsApiAccess, requireOpsPageAccess } from "@/lib/auth";

const isOpsApiPath = (pathname: string): boolean =>
  pathname === "/api/ops" || pathname.startsWith("/api/ops/");

const isOpsPagePath = (pathname: string): boolean =>
  pathname === "/ops" || pathname.startsWith("/ops/");

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  if (isOpsApiPath(pathname)) {
    const access = await requireOpsApiAccess(request);
    return access.allowed ? NextResponse.next() : access.response;
  }

  if (isOpsPagePath(pathname)) {
    const access = await requireOpsPageAccess(request);
    return access.allowed ? NextResponse.next() : access.response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/ops/:path*", "/api/ops/:path*"]
};
