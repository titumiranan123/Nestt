import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import { AppConfigService } from '../../config/app.config.js';
import { RedisAuthStore } from '../../modules/auth/redis-auth-store.service.js';
import { AuthCrypto } from '../../modules/auth/services/auth-crypto.service.js';
import { JwtAuthGuard, type AuthRequest } from '../guards/jwt-auth.guard.js';
import { apiLimits, resolveApiPolicy } from './api-policy.js';
import { resolveClientIp, resolveDevice, type ApiRequest } from './request-identity.js';
import { RateLimitExceeded } from './rate-limit.exception.js';

type Limits = { ip?: number; device?: number; user?: number };

@Injectable()
export class ApiPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly config: AppConfigService,
    private readonly jwt: JwtAuthGuard,
    private readonly redis: RedisAuthStore,
    private readonly crypto: AuthCrypto,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const handler = context.getHandler();
    const controller = context.getClass();
    const http = context.switchToHttp();
    const request = http.getRequest<AuthRequest & ApiRequest>();
    const response = http.getResponse<Response>();
    const read = request.method === 'GET' || request.method === 'HEAD';
    const policy = resolveApiPolicy(this.reflector, context, read);
    const access = policy?.access ?? 'authenticated';
    const profile = policy?.limit === 'order-read' && !read
      ? 'order-write'
      : policy?.limit ?? (read ? 'user-read' : 'user-write');
    if (profile === 'health' && access === 'public') return true;

    const { OTP_HMAC_SECRET, API_PROXY_SECRET } = this.config.values;
    const limits: Limits = apiLimits[profile];
    const action = `${controller.name}.${handler.name}`;
    request.rateLimitIp = resolveClientIp(request, API_PROXY_SECRET);
    if (access !== 'public') response.setHeader('Cache-Control', 'no-store');

    // The IP counter runs before authentication and business logic.
    if (limits.ip) await this.check(action, 'ip', request.rateLimitIp, limits.ip);
    const device = limits.device ? resolveDevice(request, response, OTP_HMAC_SECRET) : undefined;
    if (device && limits.device) await this.check(action, 'device', device, limits.device);
    if (access === 'authenticated' || (access === 'optional' && request.headers.authorization)) {
      if (!(await this.jwt.canActivate(context))) return false;
      if (limits.user) await this.check(action, 'user', request.authUserId, limits.user);
    }
    return true;
  }

  private async check(action: string, dimension: string, value: string, limit: number) {
    const key = this.crypto.tokenHash(`${action}\0${dimension}\0${value}`);
    const retryAfter = await this.redis.hitLimit(`api:${dimension}:${key}`, limit, 60);
    if (retryAfter) throw new RateLimitExceeded(retryAfter);
  }
}
