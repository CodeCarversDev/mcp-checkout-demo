import { Controller, Get, Header, Inject, Param } from '@nestjs/common';
import { SERVER_ENV, type ServerEnv } from '../config/env.js';
import { CheckoutService } from '../services/checkout.service.js';
import { checkoutView } from '../views/checkout.view.js';

@Controller('checkout')
export class CheckoutController {
  constructor(
    @Inject(CheckoutService) private readonly checkout: CheckoutService,
    @Inject(SERVER_ENV) private readonly env: ServerEnv
  ) {}

  @Get(':id')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  // Each load creates a PaymentIntent: keep crawlers and link previews out.
  @Header('X-Robots-Tag', 'noindex, nofollow')
  async show(@Param('id') id: string): Promise<string> {
    return checkoutView(await this.checkout.start(id), this.env.STRIPE_PUBLISHABLE_KEY);
  }
}
