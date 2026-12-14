import { formatUsd, formatUsdCents, taxCents } from '../lib/money.js';
import { escapeHtml } from '../lib/text.js';
import type { CheckoutSession, Product } from '../types/index.js';
import { isLowStock, stockLabel } from '../lib/stock.js';
import { ICONS, layoutView } from './layout.view.js';

/** Stripe.js must load from js.stripe.com, never from a bundle (PCI). */
export const STRIPE_JS_URL = 'https://js.stripe.com/endive/stripe.js';

export function checkoutView(session: CheckoutSession, publishableKey: string): string {
  const { product, allInCents, checkedAt, orderId, clientSecret } = session;
  const data = {
    publishableKey,
    clientSecret,
    returnUrl: `/order/${orderId}`,
  };
  const body = `
<div class="checkout">
<section class="card" aria-label="Order summary">
  ${productHeader(product)}
  ${priceRows(product, allInCents)}
  <p class="note ok" role="status">${ICONS.check}<span>Price and stock re-checked just now, at
    <time datetime="${checkedAt.toISOString()}">${escapeHtml(utcClock(checkedAt))}</time>.</span></p>
</section>
<section class="card pay">
  <h2>Payment</h2>
  <p class="muted">Your card is authorized now and charged only after the supplier confirms the order.</p>
  <form id="payment-form">
    <div id="payment-element"></div>
    <button id="pay" type="submit" disabled>Authorize ${escapeHtml(formatUsd(allInCents))}</button>
    <p id="error" class="error" role="alert"></p>
  </form>
  <p class="muted small">Test card: <span class="num">4242 4242 4242 4242</span>, any future date, any CVC.</p>
</section>
</div>
<script type="application/json" id="checkout-data">${jsonForScript(data)}</script>
<script>${CHECKOUT_SCRIPT}</script>`;
  return layoutView({
    title: `Checkout: ${product.title}`,
    body,
    wide: true,
    head: `<script src="${STRIPE_JS_URL}"></script>`,
  });
}

export function outOfStockView(productTitle: string): string {
  return layoutView({
    title: 'Out of stock',
    body: `
<section class="card">
  <h1>${escapeHtml(productTitle)}</h1>
  <p class="note warn" role="status">${ICONS.alert}<span>Out of stock. We re-checked with the supplier just now, so no payment was taken.</span></p>
  <p class="muted next">Ask the assistant for another product.</p>
</section>`,
  });
}

export function productHeader(
  product: Pick<Product, 'title' | 'description' | 'imageUrl' | 'supplierEta' | 'stock'>
): string {
  const stock = stockLabel(product.stock);
  const stockClass = isLowStock(product.stock) ? 'stock low' : 'stock';
  return `<div class="product">
    <img src="${escapeHtml(product.imageUrl)}" alt="" width="160" height="160">
    <div>
      <h1>${escapeHtml(product.title)}</h1>
      <p class="muted">${escapeHtml(product.description)}</p>
      <p class="muted eta">${escapeHtml(product.supplierEta)}</p>
      <p class="${stockClass}">${escapeHtml(stock)}</p>
    </div>
  </div>`;
}

function priceRows(product: Product, allInCents: number): string {
  const percent = (product.taxRateBps / 100).toFixed(2).replace(/\.?0+$/, '');
  return `<table class="rows num">
    <tr><th scope="row">Price</th><td>${formatUsdCents(product.priceCents)}</td></tr>
    <tr><th scope="row">Shipping</th><td>${formatUsdCents(product.shippingCents)}</td></tr>
    <tr><th scope="row">Tax (${percent}%)</th><td>${formatUsdCents(taxCents(product))}</td></tr>
    <tr class="total"><th scope="row">All-in</th><td>${formatUsdCents(allInCents)}</td></tr>
  </table>`;
}

/** "3:48 PM UTC": the server-side text, replaced by the viewer's local time in the browser. */
function utcClock(date: Date): string {
  const time = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(date);
  return `${time} UTC`;
}

/** JSON safe inside a <script> element: no "</script>" or HTML comment openers. */
function jsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
}

const CHECKOUT_SCRIPT = `
(function () {
  var checked = document.querySelector('time[datetime]');
  if (checked) {
    checked.textContent = new Date(checked.dateTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  var data = JSON.parse(document.getElementById('checkout-data').textContent);
  var errorEl = document.getElementById('error');
  var pay = document.getElementById('pay');
  var label = pay.textContent;
  if (typeof Stripe !== 'function') {
    errorEl.textContent = 'Could not load the payment form. Check your connection and reload.';
    return;
  }
  var dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  var stripe = Stripe(data.publishableKey);
  var elements = stripe.elements({
    clientSecret: data.clientSecret,
    appearance: {
      theme: dark ? 'night' : 'stripe',
      variables: {
        colorPrimary: dark ? '#4cc38a' : '#13603c',
        colorBackground: dark ? '#181b1f' : '#ffffff',
        borderRadius: '8px',
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
      },
      rules: {
        '.Tab--selected, .Tab--selected:hover, .Tab--selected:focus': {
          backgroundColor: dark ? '#181b1f' : '#ffffff',
          borderColor: dark ? '#4cc38a' : '#13603c',
          color: dark ? '#eceef1' : '#121418',
          boxShadow: '0 0 0 1px ' + (dark ? '#4cc38a' : '#13603c')
        },
        '.TabIcon--selected': { fill: dark ? '#4cc38a' : '#13603c' },
        '.TabLabel--selected': { color: dark ? '#eceef1' : '#121418' }
      }
    },
    loader: 'auto'
  });
  var paymentElement = elements.create('payment', { layout: 'tabs' });
  paymentElement.mount('#payment-element');
  paymentElement.on('ready', function () { pay.disabled = false; });
  document.getElementById('payment-form').addEventListener('submit', async function (event) {
    event.preventDefault();
    pay.disabled = true;
    pay.textContent = 'Authorizing…';
    errorEl.textContent = '';
    var message = '';
    try {
      var result = await stripe.confirmPayment({
        elements: elements,
        confirmParams: { return_url: new URL(data.returnUrl, window.location.origin).href }
      });
      if (result.error) message = result.error.message || 'Payment failed. Try again.';
    } catch (e) {
      message = 'Payment failed. Try again.';
    }
    if (message) {
      errorEl.textContent = message;
      pay.textContent = label;
      pay.disabled = false;
    }
  });
})();
`;
