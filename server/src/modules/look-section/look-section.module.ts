import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { AdminLookSectionController, PublicLookSectionController } from './look-section.controller.js';
import { LookSectionService } from './look-section.service.js';
@Module({ imports: [AuthModule], controllers: [AdminLookSectionController, PublicLookSectionController], providers: [LookSectionService, RolesGuard, PermissionsGuard] })
export class LookSectionModule {}
