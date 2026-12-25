import { NextRequest, NextResponse } from "next/server";

const ACCESS_TOKEN_COOKIE = "lb_access_token";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow login page, auth endpoints, MCP & webhook endpoints (use Bearer token), and static assets
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/mcp") ||
    pathname.startsWith("/api/webhooks") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico")
  ) {
    return NextResponse.next();
  }

  const hasSessionCookie = Boolean(req.cookies.get(ACCESS_TOKEN_COOKIE)?.value);

  // For API routes, return 401 JSON cleanly
  if (pathname.startsWith("/api/")) {
    if (!hasSessionCookie) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in at /login." },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // For browser pages, redirect to /login
  if (!hasSessionCookie) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
