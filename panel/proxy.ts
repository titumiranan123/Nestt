import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { readSessionToken } from "@/lib/auth/session-cookie";
import { isStaffRole } from "@/lib/rbac/roles";
import { can } from "@/lib/rbac/can";
import { permissionForAdminPath } from "@/lib/admin-navigation";

export async function proxy(request: NextRequest) {
  const token = await readSessionToken(request.headers);
  const sessionExpired = token?.authError === "RefreshTokenError";
  if (request.nextUrl.pathname === "/login") {
    if (sessionExpired) return NextResponse.next();
    if (token?.sub && isStaffRole(token.role)) return NextResponse.redirect(new URL("/admin", request.url));
    return NextResponse.next();
  }
  if (sessionExpired) return NextResponse.redirect(new URL("/login?error=SessionExpired", request.url));
  if (!token?.sub || !isStaffRole(token.role)) {
    const login = new URL("/login", request.url);
    login.searchParams.set("callbackUrl", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(login);
  }
  const requiredPermission = permissionForAdminPath(request.nextUrl.pathname);
  if (!requiredPermission || !can(requiredPermission, token.permissions ?? [])) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/login"] };
