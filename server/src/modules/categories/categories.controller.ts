import { Controller, Get, Param } from '@nestjs/common';
import { CategoriesService } from './categories.service.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { CachePublic } from '../../common/api-policy/public-cache.js';

@Controller('categories')
@ApiPolicy('public', 'public-read')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @CachePublic('catalog', 60)
  list() {
    return this.categories.listPublished();
  }

  @Get(':slug')
  @CachePublic('catalog', 60)
  get(@Param('slug') slug: string) {
    return this.categories.getPublished(slug);
  }
}
