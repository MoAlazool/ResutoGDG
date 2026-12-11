import type { PublicMenuProduct } from '@resuto/contracts';
import { describe, expect, it } from 'vitest';
import { compileCatalogCss } from './catalog-css';
import { orderGuestProducts } from './product-order';

describe('Studio catalogue design', () => {
  it('shows selected dishes in the configured order and retains new and unranked dishes', () => {
    const items = ['a', 'b', 'c', 'd'].map((id) => ({ id } as PublicMenuProduct));
    expect(orderGuestProducts(items, ['c', 'missing', 'a']).map((item) => item.id)).toEqual(['c', 'a', 'b', 'd']);
    expect(items.map((item) => item.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('scopes approved styles and responsive rules to the selected page', () => {
    expect(compileCatalogCss('.gx-grid { gap: 18px } @media (max-width: 768px) { .gx-dish { border-radius: 8px } }', 'order'))
      .toBe('.gx-grid[data-studio-page="order"]{gap:18px;}@media (max-width: 768px){.gx-grid[data-studio-page="order"] .gx-dish{border-radius:8px;}}');
  });

  it.each([
    'body { color: red }',
    '.gx-dish, .outside { color: red }',
    '@import "https://example.com/style.css";',
    '.gx-dish { background-color: url(https://example.com/x) }',
    '.gx-dish { color: red </style> }',
  ])('rejects code outside the catalogue design rules: %s', (source) => {
    expect(compileCatalogCss(source, 'menu')).toBeNull();
  });
});
