import type { PublicSiteSection } from '@resuto/contracts';
import type { CSSProperties } from 'react';
import sanitizeHtml from 'sanitize-html';
import { loc, price, type SiteLocale } from './site-utils';

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

function bind(html: string, values: Record<string, string>) {
  return html.replace(/{{(\w+)}}/g, (_, key: string) => escapeHtml(values[key] ?? ''));
}

export function sectionCodeDocument(content: PublicSiteSection['content'], locale: SiteLocale) {
  const code = content.code;
  if (!code) return '';
  const shared = { headline: loc(content.headline, locale), body: loc(content.body, locale), badge: loc(content.badge, locale) };
  const html = code.html.replace(/{{#products}}([\s\S]*?){{\/products}}/g, (_, card: string) =>
    (content.products ?? []).map((product) => {
      const old = product.compareAtMinor;
      const discounted = old != null && old > product.priceMinor;
      return bind(card.replace(/{{#discount}}([\s\S]*?){{\/discount}}/g, (_, part: string) => discounted ? part : ''), {
        ...shared,
        name: loc({ en: product.name, ar: product.nameAr ?? undefined }, locale),
        description: loc({ en: product.description ?? undefined, ar: product.descriptionAr ?? undefined }, locale),
        price: price(product.priceMinor, product.currency, locale),
        oldPrice: discounted ? price(old, product.currency, locale) : '',
      });
    }).join(''));
  const markup = sanitizeHtml(bind(html, shared), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 's', 'del', 'bdi'],
    allowedAttributes: { '*': ['class', 'id', 'dir', 'lang', 'aria-label', 'aria-hidden'] },
    disallowedTagsMode: 'discard',
    nonTextTags: ['style', 'script', 'textarea', 'option', 'iframe', 'noscript'],
  });
  const css = code.css.replace(/</g, '\\3c ');
  const csp = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
  return `<!doctype html><html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${csp}"><style>body{margin:0;font-family:system-ui,sans-serif}*,*::before,*::after{box-sizing:border-box}${css}</style></head><body>${markup}</body></html>`;
}

export function SectionCode({ section, locale, title }: { section: PublicSiteSection; locale: SiteLocale; title: string }) {
  const code = section.content.code;
  if (!code) return null;
  return <iframe className="studio-code-section" title={loc(section.content.headline, locale) || title}
    sandbox="" referrerPolicy="no-referrer" loading="lazy" srcDoc={sectionCodeDocument(section.content, locale)}
    style={{ '--code-desktop-height': `${code.desktopHeight}px`, '--code-mobile-height': `${code.mobileHeight}px` } as CSSProperties} />;
}
