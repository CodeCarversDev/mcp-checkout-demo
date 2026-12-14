import { Controller, Get, Header, Inject, Param, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { SameOriginGuard } from '../guards/same-origin.guard.js';
import { OrdersService } from '../services/orders.service.js';
import { orderView } from '../views/order.view.js';

@Controller('order')
export class OrdersController {
  constructor(@Inject(OrdersService) private readonly orders: OrdersService) {}

  @Get(':id')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  async show(@Param('id') id: string): Promise<string> {
    return orderView(await this.orders.get(id));
  }

  @Post(':id/capture')
  @UseGuards(SameOriginGuard)
  async capture(@Param('id') id: string, @Res() res: Response): Promise<void> {
    const order = await this.orders.confirmBySupplier(id);
    res.redirect(303, `/order/${order.id}`);
  }

  @Post(':id/cancel')
  @UseGuards(SameOriginGuard)
  async cancel(@Param('id') id: string, @Res() res: Response): Promise<void> {
    const order = await this.orders.declineBySupplier(id);
    res.redirect(303, `/order/${order.id}`);
  }
}
