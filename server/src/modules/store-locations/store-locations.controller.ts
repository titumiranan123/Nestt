import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put,
  StreamableFile, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { RoleEnum } from '@prisma/client';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { saveStoreSchema, type SaveStore } from './store-locations.schemas.js';
import { StoreLocationsService } from './store-locations.service.js';
import { storeWorkbookLimit, storeWorkbookMime, StoreWorkbookService, type StoreWorkbookFile } from './store-workbook.service.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { CachePublic, InvalidatePublicCache } from '../../common/api-policy/public-cache.js';

const StoreFile = FileInterceptor('file', { limits: { fileSize: storeWorkbookLimit, files: 1, fields: 0 } });

@Controller('admin/store-locations')
@InvalidatePublicCache('store-locations')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.MANAGER, RoleEnum.SUPPORT)
export class AdminStoreLocationsController {
  constructor(private readonly stores: StoreLocationsService, private readonly workbooks: StoreWorkbookService) {}

  @Get()
  @RequirePermissions('website:read')
  list() {
    return this.stores.list();
  }

  @Get('district-options')
  @RequirePermissions('website:read')
  districts() {
    return this.stores.districts();
  }

  @Post()
  @RequirePermissions('website:create')
  create(@Body(new ZodValidationPipe(saveStoreSchema)) data: SaveStore) {
    return this.stores.create(data);
  }

  @Put(':id')
  @RequirePermissions('website:update')
  update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodValidationPipe(saveStoreSchema)) data: SaveStore) {
    return this.stores.update(id, data);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePermissions('website:delete')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.stores.remove(id);
  }

  @Get('import/template')
  @RequirePermissions('website:read')
  template() {
    return this.download(false);
  }

  @Get('import/export')
  @RequirePermissions('website:read')
  export() {
    return this.download(true);
  }

  @Post('import/preview')
  @HttpCode(200)
  @RequirePermissions('website:create', 'website:update')
  @UseInterceptors(StoreFile)
  preview(@UploadedFile() file?: StoreWorkbookFile) {
    return this.workbooks.preview(file);
  }

  @Post('import/apply')
  @HttpCode(200)
  @RequirePermissions('website:create', 'website:update')
  @UseInterceptors(StoreFile)
  apply(@UploadedFile() file?: StoreWorkbookFile) {
    return this.workbooks.apply(file);
  }

  private async download(includeStores: boolean) {
    const file = await this.workbooks.download(includeStores);
    return new StreamableFile(file, {
      type: storeWorkbookMime,
      disposition: `attachment; filename="store-locations-${includeStores ? 'export' : 'template'}.xlsx"`,
    });
  }
}

@Controller('public/store-locations')
@ApiPolicy('public', 'public-read')
export class PublicStoreLocationsController {
  constructor(private readonly stores: StoreLocationsService) {}

  @Get()
  @CachePublic('store-locations', 60)
  list() {
    return this.stores.listPublic();
  }
}
