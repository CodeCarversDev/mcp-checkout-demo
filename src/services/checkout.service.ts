import { Inject, Injectable } from '@nestjs/common';

import { NotFoundError, OutOfStockError } from '../lib/errors.js';
import { createLogger } from '../lib/logging/logger.js';
import { allInCents } from '../lib/money.js';
import { isInStock } from '../lib/stock.js';
import { StripeProvider } from '../providers/stripe.provider.js';
import { OrdersRepository } from '../repositories/orders.repository.js';
import type { CheckoutSession } from '../types/index.js';
import { productIdSchema } from '../validators/index.js';
import { CatalogService } from './catalog.service.js';

const log = createLogger('checkout');

@Injectable()
export class CheckoutService {
  constructor(
    @Inject(CatalogService) private readonly catalog: CatalogService,
    @Inject(StripeProvider) private readonly payments: StripeProvider,
    @Inject(OrdersRepository) private readonly orders: OrdersRepository
  ) {}

  async start(rawProductId: string): Promise<CheckoutSession> {
    const parsedId = productIdSchema.safeParse(rawProductId);
    if (!parsedId.success) throw new NotFoundError('Product not found.', 'product_not_found');
    const productId = parsedId.data;

    const product = await this.catalog.findById(productId);
    const checkedAt = new Date();
    if (!product) throw new NotFoundError('Product not found.', 'product_not_found');
    if (!isInStock(product)) {
      log.info('checkout refused: out of stock', { productId });
      throw new OutOfStockError(product.id, product.title);
    }

    const amount = allInCents(product);
    const payment = await this.payments.authorize({
      amountCents: amount,
      description: product.title,
      productId: product.id,
    });
    const order = await this.orders.create({
      paymentId: payment.id,
      productId: product.id,
      productTitle: product.title,
      amountCents: amount,
    });

    log.info('checkout ready', { productId, orderId: order.id, amountCents: amount });

    return {
      product,
      allInCents: amount,
      checkedAt,
      orderId: order.id,
      clientSecret: payment.clientSecret,
    };
  }
}
