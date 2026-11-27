import { Controller, Get } from '@nestjs/common';
import { PaymentConfigService } from './payment-config.service.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { CachePublic } from '../../common/api-policy/public-cache.js';

@Controller('payments')
@ApiPolicy('public', 'public-read')
export class PaymentConfigPublicController {
  constructor(private readonly paymentConfig: PaymentConfigService) {}

  @Get('config')
  @CachePublic('payment', 15)
  async getPublicConfig() {
    const settings = await this.paymentConfig.getSettings();
    return { sslCommerzEnabled: settings.ssl?.status === true };
  }
}
