import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import {
  publicCheckoutQuoteSchema,
  publicStorefrontCheckoutSchema,
  submitPublicCheckoutSchema,
} from './dto/order.schemas.js';
import type {
  PublicStorefrontCheckout,
  QuoteOrder,
  SubmitPublicCheckout,
} from './dto/order.schemas.js';
import { OrdersService } from './orders.service.js';
import { clientIp } from '../../common/api-policy/request-identity.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { CachePublic } from '../../common/api-policy/public-cache.js';

@Controller('public-checkout')
export class PublicCheckoutController {
  constructor(private readonly orders: OrdersService) {}

  @Get('delivery-areas')
  @ApiPolicy('public', 'public-read')
  @CachePublic('delivery', 60)
  deliveryAreas() {
    return this.orders.listDeliveryAreas();
  }

  @Post('quote')
  @ApiPolicy('guest', 'order-quote')
  quote(@Body(new ZodValidationPipe(publicCheckoutQuoteSchema)) body: QuoteOrder) {
    return this.orders.quotePublic(body);
  }

  @Post('otp')
  @ApiPolicy('guest', 'order-otp')
  requestCode(
    @Body(new ZodValidationPipe(publicStorefrontCheckoutSchema)) body: PublicStorefrontCheckout,
    @Req() req: Request,
  ) {
    return this.orders.requestPublicCheckoutCode(body, clientIp(req));
  }

  @Post('complete')
  @ApiPolicy('guest', 'order-write')
  complete(
    @Body(new ZodValidationPipe(submitPublicCheckoutSchema)) body: SubmitPublicCheckout,
    @Req() req: Request,
  ) {
    return this.orders.completePublicCheckout(body, clientIp(req));
  }
}
