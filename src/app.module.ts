import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';

import { getServerEnv, SERVER_ENV } from './config/env.js';
import { AppErrorFilter } from './filters/app-error.filter.js';
import { PrismaService } from './lib/prisma.js';
import { stripeProviders } from './providers/stripe.provider.js';
import { CatalogRepository } from './repositories/catalog.repository.js';
import { OrdersRepository } from './repositories/orders.repository.js';
import { CheckoutController } from './routes/checkout.controller.js';
import { HomeController } from './routes/home.controller.js';
import { McpController } from './routes/mcp.controller.js';
import { OrdersController } from './routes/orders.controller.js';
import { CatalogService } from './services/catalog.service.js';
import { CheckoutService } from './services/checkout.service.js';
import { McpServerService } from './services/mcp-server.service.js';
import { OrdersService } from './services/orders.service.js';
import { SearchProductsService } from './services/search-products.service.js';

/** routes → services → repositories / providers. */
@Module({
  controllers: [HomeController, McpController, CheckoutController, OrdersController],
  providers: [
    { provide: SERVER_ENV, useFactory: getServerEnv },
    { provide: APP_FILTER, useClass: AppErrorFilter },
    PrismaService,
    ...stripeProviders,
    CatalogRepository,
    OrdersRepository,
    CatalogService,
    SearchProductsService,
    McpServerService,
    CheckoutService,
    OrdersService,
  ],
})
export class AppModule {}
