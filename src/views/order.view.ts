import { formatUsd } from '../lib/money.js';
import { escapeHtml } from '../lib/text.js';
import type { Order, OrderStatus } from '../types/index.js';
import { ICONS, layoutView } from './layout.view.js';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  authorized: 'Authorized, not charged yet',
  captured: 'Captured',
  canceled: 'Canceled, hold released',
  awaiting_payment: 'Payment not completed',
  processing: 'Processing payment',
};

const STATUS_NOTES: Record<OrderStatus, string> = {
  authorized:
    'The amount is held on the card. It is charged only when the supplier confirms the order.',
  captured: 'The supplier confirmed the order and the payment was captured.',
  canceled:
    'The supplier declined the order. The hold on the card was released; nothing was charged.',
  awaiting_payment: 'The payment was not completed. Go back to checkout to try again.',
  processing: 'Stripe is still processing the payment. Reload in a moment.',
};

type StepState = 'done' | 'current' | 'todo' | 'stopped' | 'released';
type Step = [label: string, state: StepState];

/** The three stops of the money: held on the card, supplier answer, charged or released. */
const TRACK: Record<OrderStatus, Step[]> = {
  awaiting_payment: [
    ['Card authorized', 'current'],
    ['Supplier confirms', 'todo'],
    ['Payment captured', 'todo'],
  ],
  processing: [
    ['Card authorized', 'current'],
    ['Supplier confirms', 'todo'],
    ['Payment captured', 'todo'],
  ],
  authorized: [
    ['Card authorized', 'done'],
    ['Supplier confirms', 'current'],
    ['Payment captured', 'todo'],
  ],
  captured: [
    ['Card authorized', 'done'],
    ['Supplier confirmed', 'done'],
    ['Payment captured', 'done'],
  ],
  canceled: [
    ['Card authorized', 'done'],
    ['Supplier declined', 'stopped'],
    ['Hold released', 'released'],
  ],
};

const STEP_STATE_TEXT: Record<StepState, string> = {
  done: 'done',
  current: 'in progress',
  todo: 'not yet',
  stopped: 'stopped',
  released: 'done',
};

export function orderView(order: Order): string {
  const id = escapeHtml(order.id);
  const actions =
    order.status === 'authorized'
      ? `<div class="supplier">
    <p class="muted small">A real supplier answers from its own system. In this demo, you answer for it.</p>
    <div class="actions">
      <form method="post" action="/order/${id}/capture">
        <button type="submit">Simulate supplier confirmation</button>
      </form>
      <form method="post" action="/order/${id}/cancel">
        <button type="submit" class="secondary">Supplier declined</button>
      </form>
    </div>
  </div>`
      : '';
  const retry =
    order.status === 'awaiting_payment'
      ? `<a class="button retry" href="/checkout/${escapeHtml(order.productId)}">Back to checkout</a>`
      : '';

  return layoutView({
    title: `Order ${order.id}`,
    body: `
<section class="card order">
  <h1 class="status ${order.status}">${ORDER_STATUS_LABELS[order.status]}</h1>
  <p class="muted">${STATUS_NOTES[order.status]}</p>
  ${trackView(order.status)}
  <dl class="facts">
    <div><dt>Product</dt><dd>${escapeHtml(order.productTitle)}</dd></div>
    <div class="total"><dt>All-in</dt><dd class="num">${formatUsd(order.amountCents)}</dd></div>
    <div><dt>Order</dt><dd><code>${id}</code></dd></div>
  </dl>
  ${retry}
  ${actions}
</section>
<p class="foot">Status read from Stripe just now.</p>`,
  });
}

function trackView(status: OrderStatus): string {
  const steps = TRACK[status]
    .map(([label, state]) => {
      const current = state === 'current' ? ' aria-current="step"' : '';
      const mark = state === 'done' || state === 'released' ? ICONS.check : '';
      return `<li class="${state}"${current}><span class="bar"></span><span class="label">${mark}${label}</span><span class="sr"> (${STEP_STATE_TEXT[state]})</span></li>`;
    })
    .join('');
  return `<ol class="track" aria-label="Payment progress">${steps}</ol>`;
}
