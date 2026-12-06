import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { AdminHeroAdsController, PublicHeroAdsController } from './hero-ads.controller.js';
import { HeroAdsService } from './hero-ads.service.js';

@Module({ imports: [AuthModule], controllers: [AdminHeroAdsController, PublicHeroAdsController], providers: [HeroAdsService, RolesGuard, PermissionsGuard] })
export class HeroAdsModule {}
