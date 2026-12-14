export interface SearchResultItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  allInCents: number;
  allIn: string;
  stock: number;
  stockLabel: string;
  supplierEta: string;
  buyUrl: string;
}

export interface SearchResult {
  query: string;
  maxPrice: number | null;
  products: SearchResultItem[];
}
