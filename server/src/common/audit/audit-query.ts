import { z } from 'zod';
export const auditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).default(''),
  actor: z.enum(['ALL', 'STAFF', 'GUEST']).default('ALL'),
  status: z.enum(['ALL', 'SUCCESS', 'FAILED']).default('ALL'),
});
export type AuditQuery = z.infer<typeof auditQuerySchema>;
