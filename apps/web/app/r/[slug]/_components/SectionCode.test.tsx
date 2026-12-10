import type { PublicSiteSection } from '@resuto/contracts';
import { describe, expect, it } from 'vitest';
import { sectionCodeDocument } from './SectionCode';

const content: PublicSiteSection['content'] = {
  headline: { ar: 'عروض' },
  products: [{
    id: 'dish', name: 'Soup', nameAr: 'شوربة', priceMinor: 8075, compareAtMinor: 9500, currency: 'EGP',
    description: null, descriptionAr: null, imageUrl: null, dietary: [],
  }],
  code: {
    html: '<h2>{{headline}}</h2>{{#products}}<article><h3>{{name}}</h3>{{#discount}}<s>{{oldPrice}}</s>{{/discount}}<strong>{{price}}</strong></article>{{/products}}',
    css: 's{color:#b12520}', desktopHeight: 520, mobileHeight: 720,
  },
};

describe('custom Studio section documents', () => {
  it('renders Arabic and binds the catalogue prices', () => {
    const html = sectionCodeDocument(content, 'ar');
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('شوربة');
    expect(html).toMatch(/<s>[^<]*95\.00[^<]*<\/s><strong>[^<]*80\.75/);
    expect(html).toContain('s{color:#b12520}');
  });

  it('omits the old price when there is no catalogue discount', () => {
    const [dish] = content.products!;
    const html = sectionCodeDocument({ ...content, products: [{ ...dish, compareAtMinor: null }] }, 'ar');
    expect(html).not.toContain('<s>');
  });

  it('drops active markup and prevents CSS from leaving its style element', () => {
    const html = sectionCodeDocument({ ...content, code: {
      ...content.code!,
      html: '<p onclick="alert(1)">{{headline}}</p><script>alert(1)</script><a href="https://example.com">link</a>',
      css: '</style><img src=x onerror=alert(1)>',
    } }, 'ar');
    expect(html).toContain("default-src 'none'");
    expect(html).not.toMatch(/<script|onclick=|<img|href=/);
  });
});
