import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppConfigService } from '../../config/app.config.js';
import type { PublicCacheOptions } from './public-cache.js';
import { PublicCacheStore } from './public-cache.store.js';

const redis = vi.hoisted(() => {
  const rows = new Map<string, string>();
  const get = vi.fn(async (key: string) => rows.get(key) ?? null);
  const set = vi.fn(async (key: string, value: string, options?: { condition?: string; expiration?: { type: string; value: number } }) => {
    if (options?.condition === 'NX' && rows.has(key)) return null;
    rows.set(key, value);
    return 'OK';
  });
  return { rows, get, set, client: { on: vi.fn(), isReady: true, withCommandOptions: () => ({ get, set }) } };
});

vi.mock('redis', () => ({ createClient: () => redis.client }));

describe('PublicCacheStore', () => {
  const options: PublicCacheOptions = { scope: 'catalog', ttl: 20, query: [] };
  const config = { values: { REDIS_URL: 'redis://127.0.0.1:6379' } } as AppConfigService;

  beforeEach(() => {
    redis.rows.clear();
    redis.client.isReady = true;
    vi.clearAllMocks();
  });

  it('reuses a cached value until its group is invalidated', async () => {
    const cache = new PublicCacheStore(config);
    const load = vi.fn(async () => ({ price: '150.00' }));
    await expect(cache.remember(options, 'item', load)).resolves.toEqual({ price: '150.00' });
    expect(redis.set).toHaveBeenLastCalledWith(expect.any(String), '{"price":"150.00"}', { expiration: { type: 'EX', value: 20 } });
    await expect(cache.remember(options, 'item', load)).resolves.toEqual({ price: '150.00' });
    expect(load).toHaveBeenCalledOnce();
    await cache.invalidate(['catalog']);
    load.mockResolvedValueOnce({ price: '160.00' });
    await expect(cache.remember(options, 'item', load)).resolves.toEqual({ price: '160.00' });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('shares concurrent misses and retries failed loads', async () => {
    const cache = new PublicCacheStore(config);
    const load = vi.fn(async () => 'found');
    expect(await Promise.all([cache.remember(options, 'item', load), cache.remember(options, 'item', load)])).toEqual(['found', 'found']);
    expect(load).toHaveBeenCalledOnce();
    load.mockRejectedValueOnce(new Error('database error'));
    await expect(cache.remember(options, 'other', load)).rejects.toThrow('database error');
    await expect(cache.remember(options, 'other', load)).resolves.toBe('found');
  });

  it('uses the database result when cache Redis is unavailable', async () => {
    redis.client.isReady = false;
    const cache = new PublicCacheStore(config);
    const load = vi.fn(async () => 'found');
    await expect(cache.remember(options, 'item', load)).resolves.toBe('found');
    expect(redis.get).not.toHaveBeenCalled();
    expect(load).toHaveBeenCalledOnce();
  });
});
