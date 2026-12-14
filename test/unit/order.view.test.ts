import { describe, expect, it } from 'vitest';

import type { Order, OrderStatus } from '../../src/types/index.js';
import { orderView } from '../../src/views/order.view.js';

const order = (status: OrderStatus): Order => ({
  id: 'ord1',
  paymentId: 'pi_1',
  productId: 'trail-shell-jacket',
  productTitle: 'Waterproof trail shell jacket',
  amountCents: 12_572,
  currency: 'usd',
  status,
  createdAt: new Date('2026-12-14T15:00:00Z'),
});

describe('orderView tracker', () => {
  it('shows the supplier step in progress while the card is only authorized', () => {
    const html = orderView(order('authorized'));
    expect(html).toContain('<li class="current" aria-current="step">');
    expect(html).toContain('Simulate supplier confirmation');
  });

  it('marks every step done once captured', () => {
    const html = orderView(order('captured'));
    expect(html.match(/<li class="done"/g)).toHaveLength(3);
    expect(html).not.toContain('Simulate supplier confirmation');
  });

  it('draws a released hold in gray, never as a captured payment', () => {
    const html = orderView(order('canceled'));
    expect(html).toContain('<li class="stopped">');
    expect(html).toMatch(/<li class="released">.*Hold released/);
    expect(html.match(/<li class="done"/g)).toHaveLength(1);
    expect(html.match(/<li class=/g)).toHaveLength(3);
  });

  it('keeps the status as the page heading', () => {
    expect(orderView(order('captured'))).toContain('<h1 class="status captured">Captured</h1>');
  });
});
