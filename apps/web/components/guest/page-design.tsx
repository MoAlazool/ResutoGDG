import type { GuestPageDesign, GuestPageSection, PublicMenu } from '@resuto/contracts';
import { SectionCode } from '@/app/r/[slug]/_components/SectionCode';
import { orderGuestProducts } from './product-order';
import { loc, type SiteLocale } from '@/app/r/[slug]/_components/site-utils';

export function GuestPageCode({ design, menu, locale, title, section }: {
  design: GuestPageDesign; menu: PublicMenu | null; locale: SiteLocale; title: string; section?: GuestPageSection;
}) {
  const products = orderGuestProducts(menu?.categories.flatMap((category) => category.products) ?? [], design.productOrder);
  return <SectionCode section={{ id: 'guest-page', kind: 'custom', content: {
    code: section ? section.code : design.code,
    headline: section?.title ?? (section ? undefined : design.heading) ?? { en: menu?.org.name ?? title, ar: menu?.org.nameAr ?? undefined },
    body: section ? section.body : design.description,
    products: products.map((p) => ({ ...p, currency: menu?.org.currency ?? 'EGP' })),
  } }} locale={locale} title={title} />;
}

export function GuestCustomSection({ section, design, menu, locale, title }: {
  section: GuestPageSection; design: GuestPageDesign; menu: PublicMenu; locale: SiteLocale; title: string;
}) {
  if (section.code) return <GuestPageCode section={section} design={design} menu={menu} locale={locale} title={title} />;
  const heading = loc(section.title, locale);
  const body = loc(section.body, locale);
  return heading || body ? <div className="gx-page-copy">
    {heading && <h2>{heading}</h2>}
    {body && <p>{body}</p>}
  </div> : null;
}
