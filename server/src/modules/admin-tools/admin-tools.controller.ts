import { Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { RoleEnum } from '@prisma/client';
import type { Response } from 'express';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { JwtAuthGuard, type AuthRequest } from '../../common/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { auditQuerySchema, type AuditQuery } from '../../common/audit/audit-query.js';
import { AdminToolsService } from './admin-tools.service.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN, RoleEnum.MANAGER, RoleEnum.SUPPORT)
export class AdminToolsController {
  constructor(private readonly tools: AdminToolsService) {}

  @Get('notifications') @RequirePermissions('marketing:read')
  notifications(@Req() req: AuthRequest, @Query(new ZodValidationPipe(z.object({ page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(20), filter: z.enum(['all', 'read', 'unread']).default('all') }))) query: { page: number; limit: number; filter: 'all' | 'read' | 'unread' }) { return this.tools.notifications(req.authUserId, query); }
  @Patch('notifications/read-all') @RequirePermissions('marketing:read')
  readAll(@Req() req: AuthRequest) { return this.tools.markAllRead(req.authUserId); }
  @Patch('notifications/:id/read') @RequirePermissions('marketing:read')
  readOne(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) { return this.tools.markRead(req.authUserId, id); }

  @Get('audit-logs') @RequirePermissions('settings:read')
  auditLogs(@Query(new ZodValidationPipe(auditQuerySchema)) query: AuditQuery) { return this.tools.auditLogs(query); }

  @Get('backups') @RequirePermissions('settings:read')
  backups() { return this.tools.backups(); }
  @Post('backups') @RequirePermissions('settings:download')
  createBackup(@Req() req: AuthRequest) { return this.tools.createBackup(req.authUserId); }
  @Get('backups/:id/download') @RequirePermissions('settings:download')
  async downloadBackup(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const file = await this.tools.backupFile(id);
    res.download(file.path, file.filename);
  }
}
