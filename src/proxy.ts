import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Define protected dashboard routes
  const isDashboardRoute = 
    path.startsWith("/dashboard") ||
    path.startsWith("/problems") ||
    path.startsWith("/collections") ||
    path.startsWith("/revision") ||
    path.startsWith("/analytics");

  const isAuthRoute = 
    path.startsWith("/login") ||
    path.startsWith("/register") ||
    path.startsWith("/forgot-password");

  // We let client-side routers handle definitive redirects to accommodate
  // the instant test-drive mock state, while exposing hook space for cookies.
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|manifest.json|icon-).*)",
  ],
};
