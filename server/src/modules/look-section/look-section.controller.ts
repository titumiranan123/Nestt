import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { RoleEnum } from '@prisma/client';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { InvalidatePublicCache } from '../../common/api-policy/public-cache.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { saveLookSectionSchema, type SaveLookSection } from './look-section.schemas.js';
import { LookSectionService } from './look-section.service.js';
@Controller('admin/look-section')
@InvalidatePublicCache('content')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.MANAGER, RoleEnum.SUPPORT)
export class AdminLookSectionController {
  constructor(private readonly service: LookSectionService) {}
  @Get('options') @RequirePermissions('website:read') options() { return this.service.options(); }
  @Get() @RequirePermissions('website:read') async get() { return { section: await this.service.get() }; }
  @Post() @RequirePermissions('website:create') create(@Body(new ZodValidationPipe(saveLookSectionSchema)) data: SaveLookSection) { return this.service.save(data, true); }
  @Put() @RequirePermissions('website:update') update(@Body(new ZodValidationPipe(saveLookSectionSchema)) data: SaveLookSection) { return this.service.save(data, false); }
}
@Controller('public/look-section')
@ApiPolicy('public', 'public-read')
export class PublicLookSectionController {
  constructor(private readonly service: LookSectionService) {}
  @Get() get() { return this.service.publicData(); }
}
