import { SetMetadata } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';

export type ApiAccess = 'public' | 'guest' | 'optional' | 'authenticated' | 'integration';

export const apiLimits = {
  'public-read': { ip: 240 },
  'public-expensive': { ip: 90 },
  'guest-write': { ip: 90, device: 20, user: 30 },
  'auth-send': { ip: 60, device: 12, user: 12 },
  'auth-verify': { ip: 60, device: 20, user: 20 },
  'auth-session': { ip: 240, device: 30 },
  'user-read': { ip: 600, device: 180, user: 240 },
  'user-write': { ip: 300, device: 60, user: 90 },
  'order-read': { ip: 240, device: 90, user: 120 },
  'order-quote': { ip: 120, device: 30, user: 45 },
  'order-otp': { ip: 60, device: 12, user: 16 },
  'order-write': { ip: 90, device: 20, user: 30 },
  'payment-callback': { ip: 600 },
  'integration-write': { ip: 1200 },
  health: {},
} satisfies Record<string, { ip?: number; device?: number; user?: number }>;

export type ApiLimit = keyof typeof apiLimits;
export type ApiRoutePolicy = { access: ApiAccess; limit?: ApiLimit };
export const API_POLICY = Symbol('api-policy');

export const ApiPolicy = (access: ApiAccess, limit?: ApiLimit) =>
  SetMetadata(API_POLICY, { access, limit } satisfies ApiRoutePolicy);

export function resolveApiPolicy(reflector: Reflector, context: ExecutionContext, read: boolean) {
  const policy = reflector.getAllAndOverride<ApiRoutePolicy>(API_POLICY, [context.getHandler(), context.getClass()]);
  return !read && policy?.access === 'public' ? undefined : policy;
}
