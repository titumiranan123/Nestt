import type { JWT } from "next-auth/jwt";
import { env } from "@/lib/env";
import { isStaffRole } from "@/lib/rbac/roles";
import type { StaffRole } from "@/lib/rbac/roles";
import { isPermission, type Permission } from "@/lib/rbac/permissions";
import { forwardApiContext, storeApiDevice } from "@/lib/backend-context";

type RotatedTokens = { accessToken: string; refreshToken: string; accessTokenExpiresAt: number };
type StaffProfile = { id: string; name: string; email?: string | null; role: StaffRole; permissions: Permission[] };
type ProfileResult =
  | { status: "valid"; user: StaffProfile }
  | { status: "expired" | "unavailable" };
type RefreshResult = { tokens: RotatedTokens; profile: ProfileResult } | { status: "expired" | "unavailable" };

const refreshes = new Map<string, Promise<RefreshResult>>();
// The BFF attaches the new cookie to the upstream response. Keep the result
// available while a long-running upload or export can still be in flight.
const refreshResultGraceMs = 135_000;

async function readStaffProfile(accessToken: string, expectedUserId: string, incoming: Headers): Promise<ProfileResult> {
  try {
    const response = await fetch(`${env.BACKEND_API_URL}/auth/me`, {
      headers: await forwardApiContext(incoming, new Headers({ authorization: `Bearer ${accessToken}`, accept: "application/json" })),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    await storeApiDevice(response);
    if (response.status === 401 || response.status === 403) return { status: "expired" };
    if (!response.ok) return { status: "unavailable" };

    const payload: unknown = await response.json();
    if (typeof payload !== "object" || payload === null || !("user" in payload) ||
        typeof payload.user !== "object" || payload.user === null) return { status: "unavailable" };
    const { id, name, email, role, permissions } = payload.user as Partial<StaffProfile>;
    if (id !== expectedUserId || !isStaffRole(role)) return { status: "expired" };
    if (typeof name !== "string" || !Array.isArray(permissions) || !permissions.every(isPermission)) {
      return { status: "unavailable" };
    }
    return { status: "valid", user: { id, name, email: typeof email === "string" ? email : null, role, permissions } };
  } catch {
    return { status: "unavailable" };
  }
}

async function requestRefresh(refreshToken: string, userId: string, incoming: Headers): Promise<RefreshResult> {
  try {
    const startedAt = Date.now();
    const response = await fetch(`${env.BACKEND_API_URL}/auth/token/refresh`, {
      method: "POST",
      headers: await forwardApiContext(incoming, new Headers({ "content-type": "application/json", accept: "application/json" })),
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    await storeApiDevice(response);
    if (response.status === 400 || response.status === 401 || response.status === 403) return { status: "expired" };
    if (!response.ok) return { status: "unavailable" };

    const payload: unknown = await response.json();
    if (typeof payload !== "object" || payload === null) return { status: "unavailable" };
    const { accessToken, refreshToken: nextRefreshToken, expiresIn } = payload as Partial<{
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
    }>;
    if (typeof accessToken !== "string" || !accessToken || typeof nextRefreshToken !== "string" || !nextRefreshToken ||
        typeof expiresIn !== "number" || !Number.isFinite(expiresIn) || expiresIn <= 0) return { status: "unavailable" };
    const tokens = { accessToken, refreshToken: nextRefreshToken, accessTokenExpiresAt: startedAt + expiresIn * 1000 };
    return { tokens, profile: await readStaffProfile(accessToken, userId, incoming) };
  } catch {
    return { status: "unavailable" };
  }
}

function refreshOnce(refreshToken: string, userId: string, incoming: Headers): Promise<RefreshResult> {
  const pending = refreshes.get(refreshToken);
  if (pending) return pending;

  const request = requestRefresh(refreshToken, userId, incoming);
  refreshes.set(refreshToken, request);
  void request.then((result) => {
    if ("tokens" in result) {
      // Requests already sent with the previous cookie can reuse this rotation.
      const expiryTimer = setTimeout(() => refreshes.delete(refreshToken), refreshResultGraceMs);
      expiryTimer.unref?.();
    } else {
      refreshes.delete(refreshToken);
    }
  });
  return request;
}

function applyProfile(token: JWT, profile: ProfileResult): { token: JWT; unavailable?: true } {
  if (profile.status === "valid") {
    const { id, name, email, role, permissions } = profile.user;
    return { token: { ...token, sub: id, name, email: email ?? token.email, role, permissions, refreshPending: undefined } };
  }
  if (profile.status === "unavailable") return { token: { ...token, refreshPending: true }, unavailable: true };
  return { token: { ...token, authError: "RefreshTokenError", refreshPending: undefined } };
}

export async function rotateAuthToken(token: JWT, incoming: Headers, force = false): Promise<{ token: JWT; unavailable?: true }> {
  if (token.authError === "RefreshTokenError") return { token };
  if (!token.sub || !token.refreshToken) return { token: { ...token, authError: "RefreshTokenError" } };

  const expiresAt = token.accessTokenExpiresAt ?? 0;
  if (!force && token.accessToken && expiresAt > Date.now() + 60_000) {
    if (!token.refreshPending) return { token };
    return applyProfile(token, await readStaffProfile(token.accessToken, token.sub, incoming));
  }

  const result = await refreshOnce(token.refreshToken, token.sub, incoming);
  if ("tokens" in result) return applyProfile({ ...token, ...result.tokens }, result.profile);
  if (result.status === "unavailable") return { token, unavailable: true };
  return { token: { ...token, authError: "RefreshTokenError" } };
}
