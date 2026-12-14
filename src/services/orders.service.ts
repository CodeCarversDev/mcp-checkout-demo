import { Inject, Injectable } from '@nestjs/common';

import { ConflictError, NotFoundError } from '../lib/errors.js';
import { createLogger } from '../lib/logging/logger.js';
import { StripeProvider, type Payment } from '../providers/stripe.provider.js';
import { OrdersRepository } from '../repositories/orders.repository.js';
import type { Order } from '../types/index.js';
import { orderIdSchema } from '../validators/index.js';

const log = createLogger('orders');

@Injectable()
export class OrdersService {
  constructor(
    @Inject(OrdersRepository) private readonly orders: OrdersRepository,
    @Inject(StripeProvider) private readonly payments: StripeProvider
  ) {}

  async get(id: string): Promise<Order> {
    const order = await this.findOrThrow(id);
    return this.sync(order, await this.payments.get(order.paymentId));
  }

  async confirmBySupplier(id: string): Promise<Order> {
    const order = await this.get(id);
    if (order.status !== 'authorized') return order;
    const payment = await this.orCurrent(id, () => this.payments.capture(order.paymentId));
    if (!payment) return this.get(id);
    const captured = await this.sync(order, payment);
    log.info('order captured', { orderId: id, amountCents: captured.amountCents });
    return captured;
  }

  async declineBySupplier(id: string): Promise<Order> {
    const order = await this.get(id);
    if (order.status !== 'authorized') return order;
    const payment = await this.orCurrent(id, () => this.payments.release(order.paymentId));
    if (!payment) return this.get(id);
    const canceled = await this.sync(order, payment);
    log.info('order canceled, hold released', { orderId: id });
    return canceled;
  }

  /**
   * Runs a state change. If a concurrent request already moved the payment
   * (confirm and decline at once), returns null so the caller shows the
   * current status instead of an error.
   */
  private async orCurrent(id: string, change: () => Promise<Payment>): Promise<Payment | null> {
    try {
      return await change();
    } catch (error) {
      if (!(error instanceof ConflictError)) throw error;
      log.info('order changed concurrently', { orderId: id });
      return null;
    }
  }

  /** Validates the raw id from the URL, then loads the order. */
  private async findOrThrow(rawId: string): Promise<Order> {
    const id = orderIdSchema.safeParse(rawId);
    if (!id.success) throw new NotFoundError('Order not found.', 'order_not_found');
    const order = await this.orders.findById(id.data);
    if (!order) throw new NotFoundError('Order not found.', 'order_not_found');
    return order;
  }

  /** Stores the payment's status when it changed; returns the order with it. */
  private async sync(order: Order, payment: Payment): Promise<Order> {
    if (payment.status === order.status) return order;
    return this.orders.updateStatus(order.id, payment.status);
  }
}
