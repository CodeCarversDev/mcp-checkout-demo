import { Stripe } from 'stripe';
import type { CatalogRepository } from '../../src/repositories/catalog.repository.js';
import type { OrdersRepository } from '../../src/repositories/orders.repository.js';
import type { StripePaymentIntentsClient } from '../../src/providers/stripe.provider.js';
import type { NewOrder, Order, OrderStatus, Product } from '../../src/types/index.js';

export function product(overrides: Partial<Product> = {}): Product {
  return {
    id: 'trail-shell-jacket',
    title: 'Waterproof trail shell jacket',
    description: 'Hooded rain shell with taped seams.',
    imageUrl: 'https://images.unsplash.com/photo-1',
    priceCents: 10_900,
    shippingCents: 800,
    taxRateBps: 800,
    stock: 2,
    supplierEta: 'Ships in 2-4 business days',
    ...overrides,
  };
}

/** In-memory CatalogRepository. */
export function fakeCatalogRepository(products: Product[]): CatalogRepository {
  return {
    findAll: async () => products.map((p) => ({ ...p })),
    findById: async (id: string) => products.find((p) => p.id === id) ?? null,
  } as unknown as CatalogRepository;
}

/** In-memory OrdersRepository. */
export function fakeOrdersRepository(): OrdersRepository & { rows: Map<string, Order> } {
  const rows = new Map<string, Order>();
  let next = 0;
  return {
    rows,
    create: async (order: NewOrder) => {
      const id = `order${String(++next).padStart(20, '0')}`;
      const row: Order = {
        id,
        currency: 'usd',
        status: 'awaiting_payment',
        createdAt: new Date(),
        ...order,
      };
      rows.set(id, row);
      return { ...row };
    },
    findById: async (id: string) => (rows.has(id) ? { ...rows.get(id)! } : null),
    updateStatus: async (id: string, status: OrderStatus) => {
      const row = { ...rows.get(id)!, status };
      rows.set(id, row);
      return { ...row };
    },
  } as unknown as OrdersRepository & { rows: Map<string, Order> };
}

type Intent = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  client_secret: string;
};

const unexpectedState = (intent: Intent) =>
  new Stripe.errors.StripeInvalidRequestError({
    code: 'payment_intent_unexpected_state',
    message: `PaymentIntent is ${intent.status}`,
  });

/**
 * Fake Stripe PaymentIntents API with manual-capture semantics. Records every
 * call so tests can assert what was (or was not) sent to Stripe.
 */
export function fakeStripe() {
  const intents = new Map<string, Intent>();
  const calls: { method: string; args: unknown[] }[] = [];
  let next = 0;
  const get = (id: string): Intent => {
    const intent = intents.get(id);
    if (!intent) {
      throw new Stripe.errors.StripeInvalidRequestError({
        code: 'resource_missing',
        message: 'No such payment_intent',
      });
    }
    return intent;
  };
  const client = {
    paymentIntents: {
      create: async (params: { amount: number }, options: unknown) => {
        calls.push({ method: 'create', args: [params, options] });
        const id = `pi_fake${++next}_${Math.random().toString(36).slice(2, 10)}`;
        const intent = {
          id,
          status: 'requires_payment_method',
          amount: params.amount,
          currency: 'usd',
          client_secret: `${id}_secret_x`,
        };
        intents.set(id, intent);
        return { ...intent };
      },
      retrieve: async (id: string) => {
        calls.push({ method: 'retrieve', args: [id] });
        return { ...get(id) };
      },
      capture: async (id: string, ...rest: unknown[]) => {
        calls.push({ method: 'capture', args: [id, ...rest] });
        const intent = get(id);
        if (intent.status === 'requires_capture') intent.status = 'succeeded';
        else if (intent.status !== 'succeeded') throw unexpectedState(intent);
        return { ...intent };
      },
      cancel: async (id: string, ...rest: unknown[]) => {
        calls.push({ method: 'cancel', args: [id, ...rest] });
        const intent = get(id);
        if (intent.status === 'succeeded') throw unexpectedState(intent);
        intent.status = 'canceled';
        return { ...intent };
      },
    },
  };
  return {
    client: client as unknown as StripePaymentIntentsClient,
    calls,
    intents,
    /** What Stripe.js does when the person pays with 4242 4242 4242 4242. */
    authorizeWithTestCard(id: string) {
      get(id).status = 'requires_capture';
    },
  };
}
