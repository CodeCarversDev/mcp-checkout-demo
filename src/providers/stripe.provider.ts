import { randomUUID } from 'node:crypto';
import { Inject, Injectable, type Provider } from '@nestjs/common';
import { Stripe } from 'stripe';
import { SERVER_ENV, type ServerEnv } from '../config/env.js';
import { ConflictError, NotFoundError, ProviderError } from '../lib/errors.js';
import type { OrderStatus } from '../types/index.js';

export interface Payment {
  id: string;
  status: OrderStatus;
  amountCents: number;
  currency: string;
}

export interface AuthorizedPayment extends Payment {
  clientSecret: string;
}

export interface AuthorizeRequest {
  amountCents: number;
  description: string;
  productId: string;
}

type PaymentIntent = Pick<
  Stripe.PaymentIntent,
  'id' | 'status' | 'amount' | 'currency' | 'client_secret'
>;

/** Narrow slice of the Stripe SDK this provider uses; tests pass a fake. */
export type StripePaymentIntentsClient = {
  paymentIntents: {
    create(
      params: Stripe.PaymentIntentCreateParams,
      options: { idempotencyKey: string }
    ): Promise<PaymentIntent>;
    retrieve(id: string): Promise<PaymentIntent>;
    capture(
      id: string,
      params: Stripe.PaymentIntentCaptureParams,
      options: { idempotencyKey: string }
    ): Promise<PaymentIntent>;
    cancel(
      id: string,
      params: Stripe.PaymentIntentCancelParams,
      options: { idempotencyKey: string }
    ): Promise<PaymentIntent>;
  };
};

export const STRIPE_CLIENT = Symbol('STRIPE_CLIENT');

@Injectable()
export class StripeProvider {
  constructor(@Inject(STRIPE_CLIENT) private readonly stripe: StripePaymentIntentsClient) {}

  async authorize(request: AuthorizeRequest): Promise<AuthorizedPayment> {
    const intent = await this.call('create a PaymentIntent', () =>
      this.stripe.paymentIntents.create(
        {
          amount: request.amountCents,
          currency: 'usd',
          capture_method: 'manual',
          automatic_payment_methods: { enabled: true },
          description: request.description,
          metadata: { product_id: request.productId, source: 'mcp-checkout-demo' },
        },
        // One PaymentIntent per checkout; the SDK's own retries reuse it.
        { idempotencyKey: `authorize-${randomUUID()}` }
      )
    );
    if (!intent.client_secret) {
      throw new ProviderError('Stripe returned a PaymentIntent without a client secret.', 'stripe');
    }
    return { ...toPayment(intent), clientSecret: intent.client_secret };
  }

  async get(paymentId: string): Promise<Payment> {
    return toPayment(
      await this.call('read the PaymentIntent', () =>
        this.stripe.paymentIntents.retrieve(paymentId)
      )
    );
  }

  /** Charges the full authorized amount. Repeats are no-ops at Stripe. */
  async capture(paymentId: string): Promise<Payment> {
    return toPayment(
      await this.call('capture the PaymentIntent', () =>
        this.stripe.paymentIntents.capture(
          paymentId,
          {},
          { idempotencyKey: `capture-${paymentId}` }
        )
      )
    );
  }

  /** Releases the hold on the card. Repeats are no-ops at Stripe. */
  async release(paymentId: string): Promise<Payment> {
    return toPayment(
      await this.call('cancel the PaymentIntent', () =>
        this.stripe.paymentIntents.cancel(
          paymentId,
          { cancellation_reason: 'abandoned' },
          { idempotencyKey: `cancel-${paymentId}` }
        )
      )
    );
  }

  private async call<T>(action: string, fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      const code = error instanceof Stripe.errors.StripeError ? error.code : undefined;
      if (code === 'resource_missing') {
        throw new NotFoundError('Payment not found.', 'payment_not_found');
      }
      if (code === 'payment_intent_unexpected_state') {
        throw new ConflictError('The payment already changed state.', 'payment_state_conflict');
      }
      throw new ProviderError(`Stripe could not ${action}.`, 'stripe', error);
    }
  }
}

/** Stripe's PaymentIntent status in the app's terms. */
export function toOrderStatus(status: Stripe.PaymentIntent.Status): OrderStatus {
  switch (status) {
    case 'requires_capture':
      return 'authorized';
    case 'succeeded':
      return 'captured';
    case 'canceled':
      return 'canceled';
    case 'processing':
      return 'processing';
    default:
      return 'awaiting_payment';
  }
}

function toPayment(intent: PaymentIntent): Payment {
  return {
    id: intent.id,
    status: toOrderStatus(intent.status),
    amountCents: intent.amount,
    currency: intent.currency,
  };
}

export const stripeProviders: Provider[] = [
  {
    provide: STRIPE_CLIENT,
    inject: [SERVER_ENV],
    useFactory: (env: ServerEnv): StripePaymentIntentsClient =>
      new Stripe(env.STRIPE_SECRET_KEY, {
        appInfo: { name: 'mcp-checkout-demo' },
        maxNetworkRetries: 2,
      }),
  },
  StripeProvider,
];
