import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { RoleEnum } from '@prisma/client';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { InvalidatePublicCache } from '../../common/api-policy/public-cache.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { saveHeroAdSchema, type SaveHeroAd } from './hero-ads.schemas.js';
import { HeroAdsService } from './hero-ads.service.js';

@Controller('admin/hero-ads')
@InvalidatePublicCache('content')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.MANAGER, RoleEnum.SUPPORT)
export class AdminHeroAdsController {
  constructor(private readonly ads: HeroAdsService) {}
  @Get() @RequirePermissions('website:read') list() { return this.ads.list(); }
  @Get(':id') @RequirePermissions('website:read') get(@Param('id', ParseUUIDPipe) id: string) { return this.ads.get(id); }
  @Post() @RequirePermissions('website:create') create(@Body(new ZodValidationPipe(saveHeroAdSchema)) data: SaveHeroAd) { return this.ads.create(data); }
  @Put(':id') @RequirePermissions('website:update') update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodValidationPipe(saveHeroAdSchema)) data: SaveHeroAd) { return this.ads.update(id, data); }
  @Delete(':id') @HttpCode(204) @RequirePermissions('website:delete') remove(@Param('id', ParseUUIDPipe) id: string) { return this.ads.remove(id); }
}

@Controller('public/hero-ads')
@ApiPolicy('public', 'public-read')
export class PublicHeroAdsController {
  constructor(private readonly ads: HeroAdsService) {}
  @Get() list() { return this.ads.listPublic(); }
}
