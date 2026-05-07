import { NextRequest, NextResponse } from "next/server";

// Note: we can't use iron-session in middleware (Edge runtime, no cookies() helper).
// Instead we just check if the session cookie exists; the actual server components
// re-validate properly via requireAuth(). This middleware just blocks the obvious
// unauthed traffic before it hits the page renderers.
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Public paths
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const cookie = req.cookies.get("clients_app_session");
  if (!cookie) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
