import { GUARDS_METADATA, METHOD_METADATA, MODULE_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { AppModule } from './app.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { BlogsModule } from './modules/blogs/blogs.module.js';
import { CatalogGroupsModule } from './modules/catalog-groups/catalog-groups.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { SeoModule } from './modules/seo/seo.module.js';
import { AttributesModule } from './modules/attributes/attributes.module.js';
import { InvoicesModule } from './modules/invoices/invoices.module.js';
import { API_POLICY, type ApiRoutePolicy } from './common/api-policy/api-policy.js';
import { PUBLIC_CACHE, type PublicCacheOptions } from './common/api-policy/public-cache.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';

type NestType = { name: string; prototype: Record<string, object> };

function registeredControllers(module: NestType, visited = new Set<NestType>()): NestType[] {
  if (visited.has(module)) return [];
  visited.add(module);
  const controllers = Reflect.getMetadata(MODULE_METADATA.CONTROLLERS, module) as NestType[] | undefined;
  const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, module) as Array<NestType | { module: NestType }> | undefined;
  return (controllers ?? []).concat((imports ?? []).flatMap((entry) => {
    const imported = typeof entry === 'function' ? entry : 'module' in entry ? entry.module : undefined;
    return imported ? registeredControllers(imported, visited) : [];
  }));
}

describe('AppModule', () => {
  it('registers the configured application and feature modules', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      AppModule,
    ) as unknown[];
    expect(imports).toContain(CatalogGroupsModule);
    expect(imports).toContain(PaymentsModule);
    expect(imports).toContain(BlogsModule);
    expect(imports).toContain(CategoriesModule);
    expect(imports).toContain(OrdersModule);
    expect(imports).toContain(SeoModule);
    expect(imports).toContain(AttributesModule);
    expect(imports).toContain(InvoicesModule);
    expect(imports).not.toContain(AppModule);
  });

  it('requires an access policy for each API and restricts shared caching to public reads', () => {
    const violations: string[] = [];
    let routes = 0;
    for (const controller of registeredControllers(AppModule as unknown as NestType)) {
      const inherited = Reflect.getOwnMetadata(API_POLICY, controller) as ApiRoutePolicy | undefined;
      const classGuards = Reflect.getOwnMetadata(GUARDS_METADATA, controller) as unknown[] | undefined;
      for (const [name, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(controller.prototype))) {
        const handler: unknown = descriptor.value;
        if (typeof handler !== 'function') continue;
        const method: unknown = Reflect.getOwnMetadata(METHOD_METADATA, handler);
        if (typeof method !== 'number') continue;
        routes++;
        const read = method === RequestMethod.GET || method === RequestMethod.HEAD;
        const explicit = Reflect.getOwnMetadata(API_POLICY, handler) as ApiRoutePolicy | undefined;
        const guards = Reflect.getOwnMetadata(GUARDS_METADATA, handler) as unknown[] | undefined;
        const policy = explicit ?? (inherited?.access === 'public' && !read ? undefined : inherited);
        const jwt = [...(classGuards ?? []), ...(guards ?? [])].includes(JwtAuthGuard);
        const cache = Reflect.getOwnMetadata(PUBLIC_CACHE, handler) as PublicCacheOptions | undefined;
        const label = `${controller.name}.${name}`;
        if (!policy && !jwt) violations.push(`${label} needs an explicit access policy`);
        if (!read && policy?.access === 'public') violations.push(`${label} is a write with a public-read policy`);
        if (cache && (method !== RequestMethod.GET || policy?.access !== 'public' || jwt)) {
          violations.push(`${label} is not eligible for shared caching`);
        }
      }
    }
    expect(routes).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  });
});
