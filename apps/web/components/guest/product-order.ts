import type { PublicMenuProduct } from '@resuto/contracts';

export function orderGuestProducts(products: PublicMenuProduct[], order?: readonly string[]): PublicMenuProduct[] {
  if (!order?.length) return products;
  const index = new Map(order.map((id, position) => [id, position]));
  return [...products].sort((a, b) => (index.get(a.id) ?? Infinity) - (index.get(b.id) ?? Infinity));
}
