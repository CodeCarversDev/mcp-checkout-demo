/**
 * Application errors. Each carries the HTTP status it surfaces as and a stable
 * `code`. Services and providers throw these by name and never set a status
 * themselves; `AppErrorFilter` (src/filters) turns them into the response.
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, statusCode = 500, code = 'application_error', details?: unknown) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, code = 'not_found', details?: unknown) {
    super(message, 404, code, details);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, code = 'validation_failed', details?: unknown) {
    super(message, 400, code, details);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string, code = 'forbidden', details?: unknown) {
    super(message, 403, code, details);
  }
}

/** The resource changed state under us (e.g. captured and canceled at once). */
export class ConflictError extends AppError {
  constructor(message: string, code = 'conflict', details?: unknown) {
    super(message, 409, code, details);
  }
}

/** The supplier re-check found no stock: no PaymentIntent is created. */
export class OutOfStockError extends AppError {
  readonly productId: string;
  readonly productTitle: string;

  constructor(productId: string, productTitle: string) {
    super(`${productTitle} is out of stock.`, 409, 'out_of_stock', { productId });
    this.productId = productId;
    this.productTitle = productTitle;
  }
}

/** An external service (Stripe) failed. The cause stays server-side, never on the wire. */
export class ProviderError extends AppError {
  readonly provider: string;
  override readonly cause?: unknown;

  constructor(message: string, provider: string, cause?: unknown) {
    super(message, 502, 'provider_error');
    this.provider = provider;
    this.cause = cause;
  }
}
