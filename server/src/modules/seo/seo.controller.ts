import { Controller, Get, Header, Param } from '@nestjs/common';
import { SeoService } from './seo.service.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { CachePublic } from '../../common/api-policy/public-cache.js';

@Controller()
@ApiPolicy('public', 'public-read')
export class SeoController {
  constructor(private readonly seo: SeoService) {}

  @Get('seo/meta/:pageName')
  @CachePublic('content', 60)
  getMeta(@Param('pageName') pageName: string) {
    return this.seo.getMeta(pageName);
  }

  @Get('robots.txt')
  @CachePublic('content', 60)
  @Header('Content-Type', 'text/plain; charset=utf-8')
  getRobots() {
    return this.seo.getRobotsContent();
  }

  @Get('sitemap.xml')
  @CachePublic('content', 60)
  @Header('Content-Type', 'application/xml; charset=utf-8')
  getSitemap() {
    return this.seo.getSitemapContent();
  }
}
