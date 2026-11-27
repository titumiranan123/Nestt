import { describe, expect, it, vi } from 'vitest';
import { NotificationService } from './notification.service.js';

describe('admin notification delivery', () => {
  it('uses the caller transaction and checks both inbox and resource permissions', async () => {
    const tx = { $executeRaw: vi.fn().mockResolvedValue(2) };
    const service = new NotificationService({} as never);
    await expect(service.notifyStaff({ type: 'ORDER', title: 'New order', body: 'Order created', target: '/admin/orders/123', permission: 'orders:read' }, tx as never)).resolves.toBe(2);
    const sql = tx.$executeRaw.mock.calls[0][0];
    expect(sql.sql).toContain('role_permissions');
    expect(sql.sql).toContain('user_permissions');
    expect(sql.values).toContain('orders:read');
    expect(sql.sql).toContain('marketing:read');
  });
  it('rejects non-admin links before writing', async () => {
    const tx = { $executeRaw: vi.fn() };
    const service = new NotificationService({} as never);
    await expect(service.notifyStaff({ type: 'ORDER', title: 'New order', body: 'Order created', target: 'https://example.com', permission: 'orders:read' }, tx as never)).rejects.toThrow();
    expect(tx.$executeRaw).not.toHaveBeenCalled();
  });
});
