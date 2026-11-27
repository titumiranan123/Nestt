import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { AdminStoreLocationsController, PublicStoreLocationsController } from './store-locations.controller.js';
import { StoreLocationsService } from './store-locations.service.js';
import { StoreWorkbookService } from './store-workbook.service.js';

@Module({
  imports: [AuthModule],
  controllers: [AdminStoreLocationsController, PublicStoreLocationsController],
  providers: [StoreLocationsService, StoreWorkbookService, RolesGuard, PermissionsGuard],
})
export class StoreLocationsModule {}
