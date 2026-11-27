import { Global, Module } from '@nestjs/common';
import { AuditMiddleware } from './audit.middleware.js';
import { AuditService } from './audit.service.js';

@Global()
@Module({ providers: [AuditService, AuditMiddleware], exports: [AuditService, AuditMiddleware] })
export class AuditModule {}
