import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { createClient } from 'redis';
import { AppConfigService } from '../../config/app.config.js';
import type { CacheScope, PublicCacheOptions } from './public-cache.js';

const MAX_PENDING_KEYS = 256;
const MAX_VALUE_BYTES = 2 * 1024 * 1024;
const COMMAND_TIMEOUT_MS = 250;
const CACHE_PREFIX = 'nestt:public-cache:v1';

@Injectable()
export class PublicCacheStore implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PublicCacheStore.name);
  private readonly client: ReturnType<typeof createClient>;
  private readonly pending = new Map<string, Promise<unknown>>();

  constructor(config: AppConfigService) {
    this.client = createClient({
      url: config.values.PUBLIC_CACHE_REDIS_URL ?? config.values.REDIS_URL,
      disableOfflineQueue: true,
      socket: { connectTimeout: 1000 },
    });
    this.client.on('error', () => this.logger.warn('Public cache Redis connection error'));
  }

  onModuleInit() {
    void this.client.connect().catch(() => this.logger.warn('Public cache Redis unavailable'));
  }

  onModuleDestroy() {
    if (this.client.isOpen) this.client.destroy();
  }

  async remember(options: PublicCacheOptions, identity: string, load: () => Promise<unknown>) {
    const key = await this.cacheKey(options.scope, identity);
    if (!key) return load();
    const redis = () => this.client.withCommandOptions({ abortSignal: AbortSignal.timeout(COMMAND_TIMEOUT_MS) });
    try {
      const cached = await redis().get(key);
      if (cached !== null) return JSON.parse(cached) as unknown;
    } catch {
      return load();
    }

    const existing = this.pending.get(key);
    if (existing) return existing;
    if (this.pending.size >= MAX_PENDING_KEYS) return load();

    const promise = load().then(async (value) => {
      try {
        const body = JSON.stringify(value);
        if (body !== undefined && Buffer.byteLength(body) <= MAX_VALUE_BYTES) {
          await redis().set(key, body, { expiration: { type: 'EX', value: options.ttl } });
        }
      } catch {
        // The database result remains usable when the cache is unavailable.
      }
      return value;
    }).finally(() => this.pending.delete(key));
    this.pending.set(key, promise);
    return promise;
  }

  async invalidate(scopes: readonly CacheScope[]) {
    if (!this.client.isReady) return;
    try {
      const redis = this.client.withCommandOptions({ abortSignal: AbortSignal.timeout(COMMAND_TIMEOUT_MS) });
      await Promise.all(scopes.map((scope) => redis.set(this.versionKey(scope), randomUUID())));
    } catch {
      this.logger.warn('Public cache invalidation will fall back to entry expiration');
    }
  }

  private versionKey(scope: CacheScope) {
    return `${CACHE_PREFIX}:${scope}:version`;
  }

  private async cacheKey(scope: CacheScope, identity: string) {
    if (!this.client.isReady) return undefined;
    try {
      const redis = this.client.withCommandOptions({ abortSignal: AbortSignal.timeout(COMMAND_TIMEOUT_MS) });
      const versionKey = this.versionKey(scope);
      let version = await redis.get(versionKey);
      if (!version) {
        const fresh = randomUUID();
        const inserted = await redis.set(versionKey, fresh, { condition: 'NX' });
        version = inserted ? fresh : await redis.get(versionKey);
      }
      if (!version) return undefined;
      const hash = createHash('sha256').update(identity).digest('hex');
      return `${CACHE_PREFIX}:${scope}:${version}:${hash}`;
    } catch {
      return undefined;
    }
  }
}
