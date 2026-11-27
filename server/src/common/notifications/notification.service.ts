import { Global, Injectable, Module } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';

type NotificationType = 'ORDER' | 'PAYMENT' | 'STOCK' | 'REVIEW' | 'CUSTOMER';
export type AdminNotificationInput = { type: NotificationType; title: string; body: string; target?: string; permission: string; excludeUserId?: string };

@Injectable()
export class NotificationService {
  constructor(private readonly db: PrismaService) {}
  // Pass the transaction that creates the event to commit both records together.
  async notifyStaff(input: AdminNotificationInput, tx: Prisma.TransactionClient | PrismaService = this.db) {
    if (input.target && !/^\/admin(?:\/|$)/.test(input.target)) throw new Error('Notification target must be an admin path');
    return tx.$executeRaw(Prisma.sql`
      INSERT INTO admin_notifications (user_id, type, title, body, target)
      SELECT u.id, ${input.type}, ${input.title}, ${input.body}, ${input.target ?? null}
      FROM users u
      WHERE u.role::text IN ('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'SUPPORT')
        AND u.status::text = 'ACTIVE'
        AND (${input.excludeUserId ?? null}::uuid IS NULL OR u.id <> ${input.excludeUserId ?? null}::uuid)
        AND NOT EXISTS (
          SELECT 1 FROM (VALUES ('marketing:read'), (${input.permission})) required(key)
          WHERE NOT EXISTS (
            SELECT 1 FROM role_permissions rp JOIN permissions p ON p.id = rp."permissionId"
            WHERE rp.role = u.role AND p.key = required.key
          ) AND NOT EXISTS (
            SELECT 1 FROM user_permissions up JOIN permissions p ON p.id = up."permissionId"
            WHERE up."userId" = u.id AND p.key = required.key AND up."revokedAt" IS NULL
              AND (up."expiresAt" IS NULL OR up."expiresAt" > NOW())
          )
        )
    `);
  }
}

@Global()
@Module({ providers: [NotificationService], exports: [NotificationService] })
export class NotificationModule {}
