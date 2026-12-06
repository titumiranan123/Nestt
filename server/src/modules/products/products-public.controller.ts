import { Controller, Get, Header, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import { ProductRecommendationsService } from './product-recommendations.service.js';
import { ProductsService } from './products.service.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { CachePublic } from '../../common/api-policy/public-cache.js';

@Controller('products')
@ApiPolicy('public', 'public-read')
export class ProductsPublicController {
  constructor(
    private readonly products: ProductsService,
    private readonly recommendations: ProductRecommendationsService,
  ) {}

  @Get()
  @CachePublic('catalog', 20)
  list() {
    return this.products.listPublic();
  }

  @Get('collections/recommended')
  @ApiPolicy('public', 'public-expensive')
  @CachePublic('catalog', 20)
  @Header('Cache-Control', 'no-store')
  recommended() {
    return this.products.listRecommended();
  }

  @Get('collections/new-arrivals')
  @CachePublic('catalog', 20)
  newArrivals() {
    return this.products.listNewArrivals();
  }

  @Get(':slug/recommendations')
  @ApiPolicy('public', 'public-expensive')
  @CachePublic('catalog', 20, ['variantId'])
  @Header('Cache-Control', 'no-store')
  @ApiQuery({ name: 'variantId', required: false, type: String, format: 'uuid' })
  getRecommendations(
    @Param('slug') slug: string,
    @Query('variantId', new ParseUUIDPipe({ optional: true })) variantId?: string,
  ) {
    return this.recommendations.list(slug, variantId);
  }

  @Get('variants/:slug')
  @CachePublic('catalog', 20)
  getVariant(@Param('slug') slug: string) {
    return this.products.getPublicByVariantSlug(slug);
  }

  @Get(':slug')
  @CachePublic('catalog', 20)
  get(@Param('slug') slug: string) {
    return this.products.getPublicBySlug(slug);
  }
}
