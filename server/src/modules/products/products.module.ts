import { Module } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthModule } from '../auth/auth.module.js';
import { UploadsModule } from '../uploads/uploads.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { ProductsAdminController } from './products-admin.controller.js';
import { ProductsCrudAdminController } from './products-crud-admin.controller.js';
import { BrandsAdminController } from './brands-admin.controller.js';
import { ProductsPublicController } from './products-public.controller.js';
import { ProductsService } from './products.service.js';
import { ProductRecommendationsService } from './product-recommendations.service.js';
import { RecommendationEventsController } from './recommendation-events.controller.js';

@Module({
  imports: [AuthModule, UploadsModule],
  controllers: [ProductsPublicController, ProductsAdminController, ProductsCrudAdminController, BrandsAdminController, RecommendationEventsController],
  providers: [ProductsService, ProductRecommendationsService, RolesGuard, PermissionsGuard, Reflector],
})
export class ProductsModule {}
