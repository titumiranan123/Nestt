import { Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import { AuditAction } from '@prisma/client';
import type { NextFunction, Response } from 'express';
import type { AuthRequest } from '../guards/jwt-auth.guard.js';
import { AuditService } from './audit.service.js';

@Injectable()
export class AuditMiddleware implements NestMiddleware {
  private readonly logger = new Logger(AuditMiddleware.name);
  constructor(private readonly audit: AuditService) {}
  use(req: AuthRequest, res: Response, next: NextFunction) {
    const path = req.originalUrl.split('?')[0];
    const isLogin = req.method === 'POST' && (/^\/auth\/(email\/login|customer\/phone\/login|customer\/phone\/login\/verify-otp)$/.test(path));
    const isLogout = req.method === 'POST' && path === '/auth/logout';
    const adminWrite = !path.startsWith('/admin/notifications/') && path.startsWith('/admin/') && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
    if (!isLogin && !isLogout && !adminWrite) return next();
    res.once('finish', () => {
      const success = res.statusCode < 400;
      // Existing services write successful customer, staff and role changes atomically.
      if (success && /^\/admin\/(customers|staff)(\/|$)/.test(path)) return;
      if (success && /^\/admin\/access\/roles\//.test(path)) return;
      if (adminWrite && !req.authUserId) return;
      const segments = path.split('/').filter(Boolean);
      const action = isLogin ? AuditAction.LOGIN : isLogout ? AuditAction.LOGOUT : res.statusCode === 403 ? AuditAction.ACCESS_DENIED : req.method === 'POST' ? AuditAction.CREATE : req.method === 'DELETE' ? AuditAction.DELETE : AuditAction.UPDATE;
      const resource = adminWrite ? segments[1] : 'authentication';
      const resourceId = adminWrite && /^[0-9a-f-]{36}$/i.test(segments[2] ?? '') ? segments[2] : undefined;
      void this.audit.log({ actorId: req.authUserId, action, resource, resourceId, status: success ? 'SUCCESS' : 'FAILED', ipAddress: req.ip, userAgent: req.headers['user-agent'], newData: { method: req.method, route: resourceId ? `/${segments.slice(0, 2).join('/')}/:id` : `/${segments.slice(0, 2).join('/')}`, httpStatus: res.statusCode } }).catch((error: unknown) => this.logger.error('Could not save audit event', error instanceof Error ? error.stack : String(error)));
    });
    next();
  }
}
