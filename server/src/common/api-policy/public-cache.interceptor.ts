import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { concatMap, from, lastValueFrom } from 'rxjs';
import { resolveApiPolicy } from './api-policy.js';
import { INVALIDATE_CACHE, PUBLIC_CACHE, type CacheScope, type PublicCacheOptions } from './public-cache.js';
import { PublicCacheStore } from './public-cache.store.js';

function cacheIdentity(request: Request, action: string, options: PublicCacheOptions) {
  const params = Object.entries(request.params).sort(([a], [b]) => a.localeCompare(b));
  const query = options.query.flatMap((key) => {
    const value = request.query[key];
    return value === undefined ? [] : [[key, value]];
  });
  if (query.some(([, value]) => typeof value !== 'string')) return undefined;
  const identity = JSON.stringify([action, params, query]);
  return identity.length <= 1024 ? identity : undefined;
}

@Injectable()
export class PublicCacheInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector, private readonly cache: PublicCacheStore) {}

  intercept(context: ExecutionContext, next: CallHandler) {
    const handler = context.getHandler();
    const controller = context.getClass();
    const request = context.switchToHttp().getRequest<Request>();
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
      const scopes = this.reflector.getAllAndMerge<CacheScope[]>(INVALIDATE_CACHE, [handler, controller]);
      if (scopes.length) {
        return next.handle().pipe(concatMap(async (value: unknown) => {
          await this.cache.invalidate([...new Set(scopes)]);
          return value;
        }));
      }
    }

    const options = this.reflector.get<PublicCacheOptions>(PUBLIC_CACHE, handler);
    if (!options || request.method !== 'GET') return next.handle();
    if (resolveApiPolicy(this.reflector, context, true)?.access !== 'public') return next.handle();
    const identity = cacheIdentity(request, `${controller.name}.${handler.name}`, options);
    if (!identity) return next.handle();
    return from(this.cache.remember(options, identity, () => lastValueFrom(next.handle())));
  }
}
