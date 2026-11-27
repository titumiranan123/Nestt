import { Controller, Get, Param, Query } from '@nestjs/common';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { blogListQuerySchema } from './dto/blog.schemas.js';
import type { BlogListQuery } from './dto/blog.schemas.js';
import { BlogsService } from './blogs.service.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { CachePublic } from '../../common/api-policy/public-cache.js';

@Controller('blogs')
@ApiPolicy('public', 'public-read')
export class BlogsController {
  constructor(private readonly blogs: BlogsService) {}

  @Get()
  @ApiPolicy('public', 'public-expensive')
  @CachePublic('content', 30, ['page', 'limit', 'search', 'category', 'tag', 'status', 'featured', 'sort'])
  list(
    @Query(new ZodValidationPipe(blogListQuerySchema)) query: BlogListQuery,
  ) {
    return this.blogs.listPublic(query);
  }

  @Get('categories')
  @CachePublic('content', 60)
  categories() {
    return this.blogs.listPublicCategories();
  }

  @Get('tags')
  @CachePublic('content', 60)
  tags() {
    return this.blogs.listPublicTags();
  }

  @Get('policies')
  @CachePublic('content', 60)
  policies() {
    return this.blogs.getPolicies();
  }

  @Get('footer')
  @CachePublic('content', 60)
  footer() {
    return this.blogs.getFooter();
  }

  @Get(':slug')
  @CachePublic('content', 60)
  get(@Param('slug') slug: string) {
    return this.blogs.getPublic(slug);
  }
}
