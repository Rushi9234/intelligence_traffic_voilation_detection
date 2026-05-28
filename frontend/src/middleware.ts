import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED = [
  "/dashboard", "/live", "/violations", "/analytics",
  "/cameras", "/reports", "/notifications", "/vehicles", "/settings", "/upload",
];

const AUTH_PAGES = ["/auth/login", "/auth/register", "/auth/forgot-password"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("sb-token")?.value
    || request.headers.get("authorization")?.replace("Bearer ", "");

  const isProtected = PROTECTED.some(p => pathname.startsWith(p));
  const isAuthPage = AUTH_PAGES.some(p => pathname.startsWith(p));

  if (isProtected && !token) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && token) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*", "/live/:path*", "/violations/:path*",
    "/analytics/:path*", "/cameras/:path*", "/reports/:path*",
    "/notifications/:path*", "/vehicles/:path*", "/settings/:path*",
    "/upload/:path*",
    "/auth/:path*",
  ],
};
