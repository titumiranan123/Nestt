import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppConfigService } from '../src/config/app.config.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { RecommendationEventsController } from '../src/modules/products/recommendation-events.controller.js';

const path = '/internal/recommendation-events';
const key = 'a-private-analytics-key-for-this-test';
const id = '00000000-0000-4000-8000-000000000001';
const createMany = vi.fn();
const config = { SIMILAR_PRODUCTS_ANALYTICS_KEY: key as string | undefined };

describe('recommendation analytics ingestion', () => {
  let app: INestApplication<App>;
  const payload = () => ({
    sessionId: id,
    cohort: 'treatment',
    event: { id, productId: id, variantId: id, kind: 'impression', ruleVersion: 'similar-products-v1', rank: 1, occurredAt: Date.now() },
  });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [RecommendationEventsController],
      providers: [
        { provide: PrismaService, useValue: { similarProductsEvent: { createMany } } },
        { provide: AppConfigService, useValue: { values: config } },
      ],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    createMany.mockReset().mockResolvedValue({ count: 1 });
    config.SIMILAR_PRODUCTS_ANALYTICS_KEY = key;
  });

  afterAll(async () => { await app?.close(); });

  it('requires the configured relay key', async () => {
    await request(app.getHttpServer()).post(path).send(payload()).expect(404);
    await request(app.getHttpServer()).post(path).set('x-nestt-analytics-key', 'wrong').send(payload()).expect(404);
    config.SIMILAR_PRODUCTS_ANALYTICS_KEY = undefined;
    await request(app.getHttpServer()).post(path).set('x-nestt-analytics-key', key).send(payload()).expect(404);
    expect(createMany).not.toHaveBeenCalled();
  });

  it('rejects out-of-range ranks, stale timestamps and extra fields', async () => {
    const data = payload();
    for (const fields of [{ rank: 5 }, { occurredAt: 0 }, { email: 'fixture@example.invalid' }]) {
      await request(app.getHttpServer()).post(path).set('x-nestt-analytics-key', key)
        .send({ ...data, event: { ...data.event, ...fields } }).expect(400);
    }
    expect(createMany).not.toHaveBeenCalled();
  });

  it('stores every event shape with an idempotent event ID', async () => {
    const { event, ...session } = payload();
    const base = { id: event.id, productId: event.productId, occurredAt: event.occurredAt };
    for (const body of [
      event,
      { ...event, kind: 'click' },
      { ...base, kind: 'add_to_cart', variantId: id },
      { ...base, kind: 'request', outcome: 'timeout', durationMs: 3000 },
    ]) {
      await request(app.getHttpServer()).post(path).set('x-nestt-analytics-key', key)
        .send({ ...session, event: body }).expect(204);
      expect(createMany).toHaveBeenLastCalledWith({
        data: { ...session, ...body, occurredAt: new Date(event.occurredAt) },
        skipDuplicates: true,
      });
    }
  });
});
