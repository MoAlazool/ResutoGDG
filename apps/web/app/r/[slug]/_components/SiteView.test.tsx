import type { PublicSite, PublicSiteSection } from '@resuto/contracts';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SiteView } from './SiteView';

vi.mock('@/lib/i18n/client', () => ({ LanguageToggle: () => null }));

function render(layout: PublicSiteSection['content']['layout'], homepageCode?: PublicSite['homepageCode']) {
  const site: PublicSite = {
    slug: 'test', homepageCode, revision: 1, publishedAt: null, preview: true, template: 'minimal', canonicalHost: null,
    org: { name: 'Test', nameAr: 'تجربة', currency: 'EGP', country: 'EG', defaultLocale: 'ar', demo: false },
    theme: { primaryColor: '#173f36', accentColor: '#ffdd99', backgroundColor: '#ffffff', font: 'manrope', logoUrl: null, heroUrl: null, tagline: {} },
    seo: { title: {}, description: {}, ogImageUrl: null },
    links: { reserve: '/reserve/test', order: '/order/test', site: '/r/test' },
    branches: [], menuHighlights: [], storefronts: [],
    sections: [{ id: 'offers', kind: 'offers', content: { layout, products: [
      { id: 'dish', name: 'Soup', nameAr: 'شوربة', description: null, descriptionAr: null,
        priceMinor: 8000, compareAtMinor: 10000, currency: 'EGP', imageUrl: '/soup.jpg', dietary: [] },
    ] } }],
  };
  return renderToStaticMarkup(<SiteView site={site} locale="ar" t={(key) => key} preview />);
}

describe('Studio offer card settings', () => {
  it('renders the configured Arabic preview with the old and current catalogue prices and no image', () => {
    const html = render({ columns: 3, mobileColumns: 1, cardImage: 'hidden', discountPrice: 'sale' });
    expect(html).toContain('data-columns="3"');
    expect(html).toContain('data-mobile-columns="1"');
    expect(html).toContain('data-price-style="sale"');
    expect(html).toMatch(/<s>.*100\.00.*<\/s><strong>.*80\.00.*<\/strong>/);
    expect(html).not.toContain('/soup.jpg');
  });

  it('keeps only the current price when that display is selected', () => {
    const html = render({ discountPrice: 'current_only' });
    expect(html).toContain('80.00');
    expect(html).not.toContain('100.00');
    expect(html).toContain('/soup.jpg');
  });
});

it('replaces the homepage sections with the saved site code in an isolated frame', () => {
  const html = render(undefined, { html: '<h1>{{headline}}</h1>', css: 'h1 { color: green; }', desktopHeight: 520, mobileHeight: 720 });
  expect(html).toContain('sandbox=""');
  expect(html).toContain('h1 { color: green; }');
  expect(html).toContain('تجربة');
  expect(html).not.toContain('/soup.jpg');
});
