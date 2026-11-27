import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { cookies, headers } from "next/headers";

const deviceHeader = "x-nestt-device";
const deviceCookie = "nestt_api_device";
const devicePattern = /^[0-9a-f-]{36}\.\d{10}\.[0-9a-f]{64}$/;

export function forwardClientIp(incoming: Pick<Headers, "get">, outgoing = new Headers()) {
  const secret = process.env.API_PROXY_SECRET;
  const trustedHeader = process.env.API_TRUSTED_IP_HEADER;
  if (!trustedHeader || !/^[a-z0-9-]+$/i.test(trustedHeader) || !secret || secret.length < 32) return outgoing;
  const ip = incoming.get(trustedHeader)?.trim();
  // The configured ingress must overwrite this header with a single client address.
  if (!ip || !isIP(ip) || ip.includes("%")) return outgoing;
  const payload = `${Math.floor(Date.now() / 1000)}|${ip}`;
  const signature = createHmac("sha256", secret).update(`nestt-client-v1|${payload}`).digest("hex");
  outgoing.set("x-nestt-client-context", `${payload}|${signature}`);
  return outgoing;
}

export async function renderClientHeaders() {
  if (!process.env.API_TRUSTED_IP_HEADER || !process.env.API_PROXY_SECRET) return undefined;
  return forwardClientIp(await headers());
}

export async function forwardApiContext(incoming: Pick<Headers, "get">, outgoing: Headers) {
  const device = (await cookies()).get(deviceCookie)?.value;
  if (device && devicePattern.test(device)) outgoing.set(deviceHeader, device);
  return forwardClientIp(incoming, outgoing);
}

export async function storeApiDevice(upstream: Response) {
  const token = upstream.headers.get(deviceHeader);
  if (!token || !devicePattern.test(token)) return;
  (await cookies()).set(deviceCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api",
    maxAge: 90 * 24 * 60 * 60,
  });
}

export function forwardRetryAfter(upstream: Response, outgoing: Headers) {
  const wait = upstream.headers.get("retry-after");
  if (upstream.status === 429 && wait && /^\d+$/.test(wait)) outgoing.set("Retry-After", wait);
}

export function proxyHeaders(upstream: Response, defaults?: HeadersInit) {
  const headers = new Headers(defaults);
  forwardRetryAfter(upstream, headers);
  if (upstream.status === 429) headers.set("Cache-Control", "no-store");
  return headers;
}
