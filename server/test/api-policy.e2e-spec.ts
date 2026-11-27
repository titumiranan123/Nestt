import { Controller, Get, HttpCode, Post, UnauthorizedException, UseGuards } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHmac } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { ApiPolicy } from '../src/common/api-policy/api-policy.js';
import { ApiPolicyModule } from '../src/common/api-policy/api-policy.module.js';
import { CachePublic, InvalidatePublicCache } from '../src/common/api-policy/public-cache.js';
import type { PublicCacheOptions } from '../src/common/api-policy/public-cache.js';
import { PublicCacheStore } from '../src/common/api-policy/public-cache.store.js';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard.js';
import { AppConfigService } from '../src/config/app.config.js';
import { ConfigModule } from '../src/config/config.module.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { AuthModule } from '../src/modules/auth/auth.module.js';
import { RedisAuthStore } from '../src/modules/auth/redis-auth-store.service.js';
import { TokenService } from '../src/modules/auth/services/token.service.js';

const proxySecret = 'proxy-signing-key-used-only-in-the-policy-tests';
const hmacSecret = 'otps-and-devices-key-used-only-in-the-policy-tests';
const getPublicCatalog = vi.fn(() => ({ name: 'Chair' }));
const guestQuote = vi.fn(() => ({ total: 42 }));

@Controller('sample-catalog')
@ApiPolicy('public', 'public-read')
class SampleCatalogController {
  @Get(':slug')
  @CachePublic('catalog', 20)
  list() { return getPublicCatalog(); }

  @Post()
  @HttpCode(204)
  @InvalidatePublicCache('catalog')
  mutate() {}
}

@Controller('sample')
class SampleController {
  @Get('new-private-route')
  privateByDefault() { return { allowed: true }; }

  @Get('existing-private-route')
  @UseGuards(JwtAuthGuard)
  existing() { return { allowed: true }; }

  @Post('guest-quote')
  @ApiPolicy('guest', 'order-quote')
  quote() { return guestQuote(); }

  @Post('guest-or-user')
  @ApiPolicy('optional', 'guest-write')
  optional() { return { allowed: true }; }
}

function clientContext(ip: string, secondsAgo = 0) {
  const payload = `${Math.floor(Date.now() / 1000) - secondsAgo}|${ip}`;
  return `${payload}|${createHmac('sha256', proxySecret).update(`nestt-client-v1|${payload}`).digest('hex')}`;
}

describe('Central API policy', () => {
  let app: INestApplication<App>;
  const hitLimit = vi.fn(async (_key: string, _limit: number, _seconds: number) => 0);
  const accessUser = vi.fn(async (token: string) => {
    if (token !== 'access-token') throw new UnauthorizedException();
    return { id: 'customer-id', role: 'CUSTOMER', status: 'ACTIVE' };
  });
  const cacheEntries = new Map<string, unknown>();
  const remember = vi.fn(async (options: PublicCacheOptions, identity: string, load: () => Promise<unknown>) => {
    const key = `${options.scope}:${identity}`;
    if (!cacheEntries.has(key)) cacheEntries.set(key, await load());
    return cacheEntries.get(key);
  });
  const invalidate = vi.fn(async () => cacheEntries.clear());

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule, ApiPolicyModule, AuthModule],
      controllers: [SampleCatalogController, SampleController],
    })
      .overrideProvider(AppConfigService).useValue({ values: { OTP_HMAC_SECRET: hmacSecret, API_PROXY_SECRET: proxySecret, SMTP_HOST: 'example.test' } })
      .overrideProvider(PrismaService).useValue({})
      .overrideProvider(TokenService).useValue({ accessUser })
      .overrideProvider(RedisAuthStore).useValue({ hitLimit })
      .overrideProvider(PublicCacheStore).useValue({ remember, invalidate })
      .compile();
    app = module.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    cacheEntries.clear();
  });

  afterAll(async () => app?.close());

  it('requires authentication on new routes and on writes in public read controllers', async () => {
    await request(app.getHttpServer()).get('/sample/new-private-route').expect(401);
    await request(app.getHttpServer()).post('/sample-catalog').expect(401);
    await request(app.getHttpServer()).get('/sample/new-private-route').set('Authorization', 'Bearer access-token').expect(200);
  });

  it('checks independent IP, device, and user counters with one bearer validation', async () => {
    const result = await request(app.getHttpServer()).get('/sample/existing-private-route')
      .set('Authorization', 'Bearer access-token').set('x-nestt-client-context', clientContext('192.0.2.2')).expect(200);
    const device = result.headers['x-nestt-device'] as string;
    expect(device).toMatch(/^[0-9a-f-]{36}\.\d{10}\.[0-9a-f]{64}$/);
    expect(accessUser).toHaveBeenCalledOnce();
    const keys = hitLimit.mock.calls.map(([key]) => key);
    expect(keys.map((key) => key.split(':')[1])).toEqual(['ip', 'device', 'user']);

    await request(app.getHttpServer()).get('/sample/existing-private-route').set('Authorization', 'Bearer access-token')
      .set('x-nestt-client-context', clientContext('192.0.2.3')).set('x-nestt-device', device).expect(200);
    expect(hitLimit.mock.calls[3][0]).not.toBe(keys[0]);
    expect(hitLimit.mock.calls[4][0]).toBe(keys[1]);
    expect(hitLimit.mock.calls[5][0]).toBe(keys[2]);
  });

  it('ignores invalid and expired forwarded addresses', async () => {
    for (const forwarded of ['', clientContext('192.0.2.2', 40), clientContext('192.0.2.2').replace('192.0.2.2', '192.0.2.8')]) {
      await request(app.getHttpServer()).get('/sample-catalog/chair')
        .set('x-nestt-client-context', forwarded).expect(200);
    }
    expect(new Set(hitLimit.mock.calls.map(([key]) => key)).size).toBe(1);
  });

  it('returns Retry-After before reaching guest checkout and keeps optional JWT validation', async () => {
    hitLimit.mockResolvedValueOnce(17);
    await request(app.getHttpServer()).post('/sample/guest-quote').expect(429).expect('Retry-After', '17');
    expect(guestQuote).not.toHaveBeenCalled();
    expect(accessUser).not.toHaveBeenCalled();
    await request(app.getHttpServer()).post('/sample/guest-quote').expect(201);
    await request(app.getHttpServer()).post('/sample/guest-or-user').expect(201);
    await request(app.getHttpServer()).post('/sample/guest-or-user').set('Authorization', 'Bearer invalid').expect(401);
  });

  it('checks rate limits on cache hits and invalidates after a successful write', async () => {
    await request(app.getHttpServer()).get('/sample-catalog/chair').expect(200);
    await request(app.getHttpServer()).get('/sample-catalog/chair?campaign=summer').expect(200);
    expect(getPublicCatalog).toHaveBeenCalledOnce();
    expect(hitLimit).toHaveBeenCalledTimes(2);
    hitLimit.mockResolvedValueOnce(9);
    await request(app.getHttpServer()).get('/sample-catalog/chair').expect(429).expect('Retry-After', '9');
    expect(remember).toHaveBeenCalledTimes(2);
    await request(app.getHttpServer()).post('/sample-catalog').set('Authorization', 'Bearer access-token').expect(204);
    expect(invalidate).toHaveBeenCalledWith(['catalog']);
    await request(app.getHttpServer()).get('/sample-catalog/chair').expect(200);
    expect(getPublicCatalog).toHaveBeenCalledTimes(2);
  });
});
