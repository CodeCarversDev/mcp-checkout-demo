import type { Product } from './product.js';

export type OrderStatus =
  'authorized' | 'captured' | 'canceled' | 'awaiting_payment' | 'processing';

export interface Order {
  id: string;
  paymentId: string;
  productId: string;
  productTitle: string;
  amountCents: number;
  currency: string;
  status: OrderStatus;
  createdAt: Date;
}

export interface NewOrder {
  paymentId: string;
  productId: string;
  productTitle: string;
  amountCents: number;
}

export interface CheckoutSession {
  product: Product;
  allInCents: number;
  checkedAt: Date;
  orderId: string;
  clientSecret: string;
}
