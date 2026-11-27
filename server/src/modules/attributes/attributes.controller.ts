import { Controller, Get, Param } from '@nestjs/common';
import { AttributesService } from './attributes.service.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { CachePublic } from '../../common/api-policy/public-cache.js';

@Controller('attributes')
@ApiPolicy('public', 'public-read')
export class AttributesController {
  constructor(private readonly attributes: AttributesService) {}

  @Get()
  @CachePublic('catalog', 60)
  list() {
    return this.attributes.listPublished();
  }

  @Get(':slug')
  @CachePublic('catalog', 60)
  get(@Param('slug') slug: string) {
    return this.attributes.getPublished(slug);
  }
}
