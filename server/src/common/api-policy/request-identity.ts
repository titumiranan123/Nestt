import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import type { Request, Response } from 'express';

export const DEVICE_HEADER = 'x-nestt-device';
const FORWARDED_CLIENT_HEADER = 'x-nestt-client-context';
const DEVICE_LIFETIME_SECONDS = 90 * 24 * 60 * 60;
const CLIENT_CONTEXT_LIFETIME_SECONDS = 30;
const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const deviceToken = new RegExp(`^(${uuid})\\.(\\d{10})\\.([0-9a-f]{64})$`);

function validSignature(secret: string, message: string, signature: string): boolean {
  if (!/^[0-9a-f]{64}$/.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(message).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

function normalizedIp(ip: string | undefined): string | undefined {
  if (!ip) return undefined;
  if (isIP(ip) === 4) return ip;
  if (isIP(ip) !== 6 || ip.includes('%')) return undefined;
  const canonical = new URL(`http://[${ip}]/`).hostname.slice(1, -1);
  const mapped = /^::ffff:([0-9a-f]+):([0-9a-f]+)$/.exec(canonical);
  if (!mapped) return canonical;
  const high = Number.parseInt(mapped[1], 16);
  const low = Number.parseInt(mapped[2], 16);
  return [high >> 8, high & 255, low >> 8, low & 255].join('.');
}

export function resolveClientIp(request: Request, secret?: string): string {
  const forwarded = secret && request.get(FORWARDED_CLIENT_HEADER);
  const match = forwarded && /^(\d{10})\|([0-9a-f:.]{3,45})\|([0-9a-f]{64})$/i.exec(forwarded);
  if (match && secret) {
    const [, timestamp, address, signature] = match;
    const now = Math.floor(Date.now() / 1000);
    const ip = normalizedIp(address);
    if (ip && Math.abs(now - Number(timestamp)) <= CLIENT_CONTEXT_LIFETIME_SECONDS &&
        validSignature(secret, `nestt-client-v1|${timestamp}|${address}`, signature)) return ip;
  }
  return normalizedIp(request.ip) ?? normalizedIp(request.socket.remoteAddress) ?? 'unknown';
}

export function resolveDevice(request: Request, response: Response, secret: string): string {
  const supplied = deviceToken.exec(request.get(DEVICE_HEADER) ?? '');
  const now = Math.floor(Date.now() / 1000);
  if (supplied) {
    const [, id, expiry, signature] = supplied;
    if (Number(expiry) > now && validSignature(secret, `nestt-device-v1|${id}|${expiry}`, signature)) return id;
  }

  const id = randomUUID();
  const expiry = now + DEVICE_LIFETIME_SECONDS;
  const signature = createHmac('sha256', secret).update(`nestt-device-v1|${id}|${expiry}`).digest('hex');
  response.setHeader(DEVICE_HEADER, `${id}.${expiry}.${signature}`);
  return id;
}

export type ApiRequest = Request & { rateLimitIp?: string };

export const clientIp = (request: ApiRequest) => request.rateLimitIp ?? request.ip ?? 'unknown';
