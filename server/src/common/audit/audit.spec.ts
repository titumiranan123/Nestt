import { EventEmitter } from 'node:events';
import { AuditAction } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { AuditMiddleware } from './audit.middleware.js';
import { AuditService, sanitizeAuditData } from './audit.service.js';

describe('shared audit logging', () => {
  it('redacts secrets recursively', () => {
    expect(sanitizeAuditData({ password: 'p', nested: { accessToken: 't', name: 'safe', apiKey: 'k' } })).toEqual({ password: '[REDACTED]', nested: { accessToken: '[REDACTED]', name: 'safe', apiKey: '[REDACTED]' } });
  });
  it('writes through the supplied transaction', async () => {
    const tx = { user: { findUnique: vi.fn().mockResolvedValue({ email: 'staff@example.com' }) }, auditLog: { create: vi.fn().mockResolvedValue({ id: 'log' }) } };
    const service = new AuditService({} as never);
    await service.log({ actorId: 'actor', action: AuditAction.UPDATE, resource: 'brand', newData: { token: 'secret' } }, tx as never);
    expect(tx.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ actorId: 'actor', newData: { token: '[REDACTED]' } }) }));
  });
  it('records failed admin requests after the response without storing the body', async () => {
    const log = vi.fn().mockResolvedValue({});
    const middleware = new AuditMiddleware({ log } as never);
    const response = Object.assign(new EventEmitter(), { statusCode: 403 });
    const request = { method: 'PATCH', originalUrl: '/admin/brands/00000000-0000-0000-0000-000000000001?token=secret', authUserId: 'actor', headers: {}, body: { password: 'secret' } };
    middleware.use(request as never, response as never, vi.fn());
    response.emit('finish');
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ action: AuditAction.ACCESS_DENIED, status: 'FAILED', resource: 'brands' }));
    expect(JSON.stringify(log.mock.calls)).not.toContain('secret');
  });
});
