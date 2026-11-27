import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AuthModule } from '../../modules/auth/auth.module.js';
import { ApiPolicyGuard } from './api-policy.guard.js';
import { RateLimitFilter } from './rate-limit.exception.js';
import { PublicCacheInterceptor } from './public-cache.interceptor.js';
import { PublicCacheStore } from './public-cache.store.js';

@Module({
  imports: [AuthModule],
  providers: [
    PublicCacheStore,
    { provide: APP_GUARD, useClass: ApiPolicyGuard },
    { provide: APP_FILTER, useClass: RateLimitFilter },
    { provide: APP_INTERCEPTOR, useClass: PublicCacheInterceptor },
  ],
})
export class ApiPolicyModule {}
