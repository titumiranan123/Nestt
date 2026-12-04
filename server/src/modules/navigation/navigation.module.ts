import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import {
  NavigationAdminController,
  NavigationPublicController,
} from './navigation.controller.js';
import { NavigationService } from './navigation.service.js';
@Module({
  imports: [AuthModule],
  controllers: [NavigationAdminController, NavigationPublicController],
  providers: [NavigationService, RolesGuard, PermissionsGuard],
})
export class NavigationModule {}
