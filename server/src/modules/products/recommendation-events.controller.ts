import {
  BadRequestException, Body, Controller, Headers, HttpCode, NotFoundException, Post,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { AppConfigService } from '../../config/app.config.js';
import { PrismaService } from '../../database/prisma.service.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';

const event = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  occurredAt: z.number().int().min(0).max(8.64e15),
});
const placement = event.extend({
  kind: z.enum(['impression', 'click']),
  variantId: z.uuid(),
  rank: z.number().int().min(1).max(4),
  ruleVersion: z.string().regex(/^[a-z0-9-]{1,64}$/),
}).strict();
const eventInput = z.strictObject({
  sessionId: z.uuid(),
  cohort: z.enum(['control', 'treatment']),
  event: z.discriminatedUnion('kind', [
    placement,
    event.extend({ kind: z.literal('add_to_cart'), variantId: z.uuid() }).strict(),
    event.extend({
      kind: z.literal('request'),
      outcome: z.enum(['ok', 'empty', 'error', 'timeout']),
      durationMs: z.number().int().min(0).max(30_000),
    }).strict(),
  ]),
});

@Controller('internal/recommendation-events')
export class RecommendationEventsController {
  constructor(private readonly db: PrismaService, private readonly config: AppConfigService) {}

  @Post()
  @ApiPolicy('integration', 'integration-write')
  @HttpCode(204)
  async record(@Headers('x-nestt-analytics-key') key: string | undefined, @Body() input: unknown) {
    const expected = this.config.values.SIMILAR_PRODUCTS_ANALYTICS_KEY;
    const actual = Buffer.from(key ?? '');
    const secret = Buffer.from(expected ?? '');
    if (!expected || actual.length !== secret.length || !timingSafeEqual(actual, secret)) {
      throw new NotFoundException();
    }

    const parsed = eventInput.safeParse(input);
    if (!parsed.success) throw new BadRequestException('Invalid recommendation event');
    const { event: { occurredAt, ...fields }, ...session } = parsed.data;
    // Preserve event order when parallel fetches arrive out of order.
    if (Math.abs(Date.now() - occurredAt) > 5 * 60_000) {
      throw new BadRequestException('Invalid recommendation event timestamp');
    }
    await this.db.similarProductsEvent.createMany({
      data: { ...fields, ...session, occurredAt: new Date(occurredAt) },
      skipDuplicates: true,
    });
  }
}
