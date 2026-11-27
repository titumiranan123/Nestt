import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { ApiPolicy } from './common/api-policy/api-policy.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  @ApiPolicy('public', 'health')
  getHealth(): { status: 'ok' } {
    return this.appService.getHealth();
  }
}
