import { NextResponse } from "next/server";

// Auth checks removed: allow all routes through now that login is gone.
export function middleware() {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
