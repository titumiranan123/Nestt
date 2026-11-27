import { Module } from '@nestjs/common';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { AuthModule } from '../auth/auth.module.js';
import {
  BundleCategoriesAdminController,
  BundlesAdminController,
  CatalogProductsAdminController,
  CollectionsAdminController,
} from './catalog-groups-admin.controller.js';
import { CatalogGroupsService } from './catalog-groups.service.js';

@Module({
  imports: [AuthModule],
  controllers: [
    CollectionsAdminController,
    BundlesAdminController,
    BundleCategoriesAdminController,
    CatalogProductsAdminController,
  ],
  providers: [CatalogGroupsService, RolesGuard, PermissionsGuard],
})
export class CatalogGroupsModule {}
