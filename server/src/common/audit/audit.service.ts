import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';

type AuditClient = Prisma.TransactionClient | PrismaService;
export type AuditInput = {
  actorId?: string | null;
  action: AuditAction;
  resource: string;
  resourceId?: string;
  targetId?: string;
  status?: 'SUCCESS' | 'FAILED';
  ipAddress?: string;
  userAgent?: string;
  oldData?: unknown;
  newData?: unknown;
};

const sensitive = /password|passwd|secret|token|authorization|cookie|otp|verification.?code|api.?key|credential/i;
export function sanitizeAuditData(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined || value === null) return undefined;
  const seen = new WeakSet<object>();
  const json = JSON.stringify(value, (key, item: unknown) => {
    if (sensitive.test(key)) return '[REDACTED]';
    if (typeof item === 'bigint') return item.toString();
    if (item && typeof item === 'object') {
      if (seen.has(item)) return '[Circular]';
      seen.add(item);
    }
    return item;
  });
  return json === undefined ? undefined : JSON.parse(json) as Prisma.InputJsonValue;
}

@Injectable()
export class AuditService {
  constructor(private readonly db: PrismaService) {}

  async log(input: AuditInput, client: AuditClient = this.db) {
    const actor = input.actorId ? await client.user.findUnique({ where: { id: input.actorId }, select: { email: true } }) : null;
    if (input.actorId && !actor) throw new NotFoundException('Audit actor not found');
    return client.auditLog.create({ data: {
      actorId: actor ? input.actorId : null,
      actorEmail: actor?.email ?? (input.actorId ? 'Unknown user' : 'Guest / system'),
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId,
      targetId: input.targetId,
      status: input.status ?? 'SUCCESS',
      ipAddress: input.ipAddress,
      userAgent: input.userAgent?.slice(0, 500),
      oldData: sanitizeAuditData(input.oldData),
      newData: sanitizeAuditData(input.newData),
    } });
  }
}
