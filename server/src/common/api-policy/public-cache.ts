import { SetMetadata } from '@nestjs/common';

export type CacheScope = 'catalog' | 'content' | 'delivery' | 'store-locations' | 'payment';
export type PublicCacheOptions = { scope: CacheScope; ttl: number; query: readonly string[] };
export const PUBLIC_CACHE = Symbol('public-cache');
export const INVALIDATE_CACHE = Symbol('invalidate-cache');

/** Opt in only for public GET handlers with identical responses for all callers. */
export const CachePublic = (scope: CacheScope, ttl: number, query: readonly string[] = []) =>
  SetMetadata(PUBLIC_CACHE, { scope, ttl, query } satisfies PublicCacheOptions);

export const InvalidatePublicCache = (...scopes: CacheScope[]) => SetMetadata(INVALIDATE_CACHE, scopes);
