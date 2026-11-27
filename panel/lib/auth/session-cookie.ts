import { getToken } from "next-auth/jwt";
import { env, isSecureCookie } from "@/lib/env";

export const sessionMaxAge = 30 * 24 * 60 * 60;
export const sessionCookie = {
  name: isSecureCookie ? "__Secure-authjs.session-token" : "authjs.session-token",
  options: { httpOnly: true, sameSite: "lax", path: "/", secure: isSecureCookie },
} as const;

export function readSessionToken(headers: Headers) {
  return getToken({
    req: { headers: { cookie: headers.get("cookie") ?? "" } },
    secret: env.AUTH_SECRET,
    cookieName: sessionCookie.name,
  });
}
