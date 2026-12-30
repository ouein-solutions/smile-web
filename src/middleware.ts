import { NextRequest, NextResponse } from "next/server";
import { requireOpsApiAccess, requireOpsPageAccess } from "@/lib/auth";
import { localeFromPath, MARKETING_LOCALE_HEADER } from "@/lib/content/locale";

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

  const locale = localeFromPath(pathname);
  if (locale === "en") return NextResponse.next();

  const headers = new Headers(request.headers);
  headers.set(MARKETING_LOCALE_HEADER, locale);

  const target = request.nextUrl.clone();
  target.pathname = pathname.slice(locale.length + 1) || "/";
  return NextResponse.rewrite(target, { request: { headers } });
}

export const config = {
  matcher: [
    "/ops/:path*", "/api/ops/:path*",
    "/ar", "/ar/privacy", "/ar/unsubscribe", "/es", "/es/privacy", "/es/unsubscribe", "/de", "/de/privacy", "/de/unsubscribe"
  ]
};
