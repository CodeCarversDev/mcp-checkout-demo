import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../lib/prisma.js';
import type { NewOrder, Order, OrderStatus } from '../types/index.js';

@Injectable()
export class OrdersRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  create(order: NewOrder): Promise<Order> {
    return this.prisma.order.create({
      select: {
        id: true,
        paymentId: true,
        productId: true,
        productTitle: true,
        amountCents: true,
        currency: true,
        status: true,
        createdAt: true,
      },
      data: order,
    });
  }

  findById(id: string): Promise<Order | null> {
    return this.prisma.order.findUnique({
      select: {
        id: true,
        paymentId: true,
        productId: true,
        productTitle: true,
        amountCents: true,
        currency: true,
        status: true,
        createdAt: true,
      },
      where: { id },
    });
  }

  updateStatus(id: string, status: OrderStatus): Promise<Order> {
    return this.prisma.order.update({
      select: {
        id: true,
        paymentId: true,
        productId: true,
        productTitle: true,
        amountCents: true,
        currency: true,
        status: true,
        createdAt: true,
      },
      where: { id },
      data: { status },
    });
  }
}
