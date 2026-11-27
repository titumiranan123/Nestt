import "server-only";
import { headers } from "next/headers";
import { getToken } from "next-auth/jwt";
import { env, isSecureCookie } from "@/lib/env";
import { ApiError, toApiError } from "@/lib/api/errors";
import { isStaffRole } from "@/lib/rbac/roles";
import { forwardApiContext } from "@/lib/backend-context";

async function getServerToken(currentHeaders: Headers): Promise<string> {
  const decoded = await getToken({
    req: { headers: new Headers(currentHeaders) },
    secret: env.AUTH_SECRET,
    secureCookie: isSecureCookie,
  });
  if (!decoded || !isStaffRole(decoded.role)) {
    throw new ApiError("Your session has expired. Sign in again.", { status: 401 });
  }
  const expiry = typeof decoded.accessTokenExpiresAt === "number" ? decoded.accessTokenExpiresAt : 0;
  if (typeof decoded.accessToken !== "string" || expiry <= Date.now() + 60_000) {
    throw new ApiError("Your session has expired. Sign in again.", { status: 401 });
  }
  return decoded.accessToken;
}

export async function serverApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const incoming = await headers();
  const token = await getServerToken(incoming);
  const url = new URL(path.replace(/^\//, ""), `${env.BACKEND_API_URL}/`);
  const outgoing = new Headers(init.headers);
  outgoing.set("Authorization", `Bearer ${token}`);
  const response = await fetch(url, {
    ...init,
    headers: await forwardApiContext(incoming, outgoing),
    cache: "no-store",
  });
  if (!response.ok) {
    let body: unknown;
    try { body = await response.json(); } catch { body = null; }
    throw toApiError(body, response.status);
  }
  return response.json() as Promise<T>;
}
