import { describe, expect, it } from 'vitest';

import { NotFoundError, OutOfStockError } from '../../src/lib/errors.js';
import { StripeProvider } from '../../src/providers/stripe.provider.js';
import { CatalogService } from '../../src/services/catalog.service.js';
import { CheckoutService } from '../../src/services/checkout.service.js';
import { OrdersService } from '../../src/services/orders.service.js';
import {
  fakeCatalogRepository,
  fakeOrdersRepository,
  fakeStripe,
  product,
} from '../support/fakes.js';

function setup() {
  const catalogRows = [
    product({ id: 'shell', stock: 2 }),
    product({ id: 'wind', title: 'Ultralight wind jacket', stock: 0 }),
  ];
  const stripe = fakeStripe();
  const provider = new StripeProvider(stripe.client);
  const orders = fakeOrdersRepository();
  const catalog = new CatalogService(fakeCatalogRepository(catalogRows));
  return {
    stripe,
    orders,
    catalogRows,
    checkout: new CheckoutService(catalog, provider, orders),
    ordersService: new OrdersService(orders, provider),
  };
}

describe('CheckoutService.start', () => {
  it('authorizes the re-checked all-in amount with manual capture', async () => {
    const { checkout, stripe } = setup();
    const session = await checkout.start('shell');
    expect(session.allInCents).toBe(12_572);
    expect(session.clientSecret).toMatch(/_secret_/);
    const [create] = stripe.calls;
    expect(create?.method).toBe('create');
    expect(create?.args[0]).toMatchObject({
      amount: 12_572,
      currency: 'usd',
      capture_method: 'manual',
      automatic_payment_methods: { enabled: true },
    });
  });

  it('reads the price at checkout time, not earlier', async () => {
    const { checkout, catalogRows } = setup();
    catalogRows[0]!.priceCents = 9_900; // supplier changed the price
    expect((await checkout.start('shell')).allInCents).toBe(9_900 + 800 + 792);
  });

  it('takes no payment when out of stock', async () => {
    const { checkout, stripe, orders } = setup();
    await expect(checkout.start('wind')).rejects.toBeInstanceOf(OutOfStockError);
    expect(stripe.calls).toEqual([]);
    expect(orders.rows.size).toBe(0);
  });

  it.each(['missing', '../etc/passwd', 'UPPER'])('treats %s as not found', async (id) => {
    const { checkout, stripe } = setup();
    await expect(checkout.start(id)).rejects.toBeInstanceOf(NotFoundError);
    expect(stripe.calls).toEqual([]);
  });
});

async function authorizedOrder() {
  const ctx = setup();
  const session = await ctx.checkout.start('shell');
  const order = ctx.orders.rows.get(session.orderId)!;
  ctx.stripe.authorizeWithTestCard(order.paymentId);
  return { ...ctx, orderId: session.orderId };
}

describe('OrdersService', () => {
  it('reads the status from Stripe: authorized after the test card', async () => {
    const { ordersService, orderId } = await authorizedOrder();
    expect((await ordersService.get(orderId)).status).toBe('authorized');
  });

  it('captures on supplier confirmation, once', async () => {
    const { ordersService, orderId, stripe } = await authorizedOrder();
    expect((await ordersService.confirmBySupplier(orderId)).status).toBe('captured');
    expect((await ordersService.confirmBySupplier(orderId)).status).toBe('captured');
    expect(stripe.calls.filter((c) => c.method === 'capture')).toHaveLength(1);
  });

  it('releases the hold when the supplier declines', async () => {
    const { ordersService, orderId, stripe } = await authorizedOrder();
    expect((await ordersService.declineBySupplier(orderId)).status).toBe('canceled');
    expect(stripe.calls.filter((c) => c.method === 'cancel')).toHaveLength(1);
  });

  it('does not capture an order that was never paid', async () => {
    const { checkout, ordersService, stripe } = setup();
    const { orderId } = await checkout.start('shell');
    expect((await ordersService.confirmBySupplier(orderId)).status).toBe('awaiting_payment');
    expect(stripe.calls.some((c) => c.method === 'capture')).toBe(false);
  });

  it('does not decline a captured order', async () => {
    const { ordersService, orderId, stripe } = await authorizedOrder();
    await ordersService.confirmBySupplier(orderId);
    expect((await ordersService.declineBySupplier(orderId)).status).toBe('captured');
    expect(stripe.calls.some((c) => c.method === 'cancel')).toBe(false);
  });

  it('shows the current status when confirm and decline race', async () => {
    const { ordersService, orderId } = await authorizedOrder();
    const [confirmed, declined] = await Promise.all([
      ordersService.confirmBySupplier(orderId),
      ordersService.declineBySupplier(orderId),
    ]);
    expect(confirmed.status).toBe(declined.status);
    expect(['captured', 'canceled']).toContain(confirmed.status);
  });

  it.each(['missing0000000000000000000', 'pi_123', '<script>'])(
    'treats %s as not found',
    async (id) => {
      const { ordersService } = setup();
      await expect(ordersService.get(id)).rejects.toBeInstanceOf(NotFoundError);
    }
  );
});
