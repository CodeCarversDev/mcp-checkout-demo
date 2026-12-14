export interface Product {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  shippingCents: number;
  taxRateBps: number;
  stock: number;
  supplierEta: string;
}

export interface SearchCriteria {
  query: string;
  maxAllInCents?: number | undefined;
  limit: number;
}
