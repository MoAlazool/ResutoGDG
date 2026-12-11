import type { GuestPageDesign, PublicMenu } from '@resuto/contracts';
import { SectionCode } from '@/app/r/[slug]/_components/SectionCode';
import { orderGuestProducts } from './product-order';
import type { SiteLocale } from '@/app/r/[slug]/_components/site-utils';

export function GuestPageCode({ design, menu, locale, title }: {
  design: GuestPageDesign; menu: PublicMenu | null; locale: SiteLocale; title: string;
}) {
  const products = orderGuestProducts(menu?.categories.flatMap((category) => category.products) ?? [], design.productOrder);
  return <SectionCode section={{ id: 'guest-page', kind: 'custom', content: {
    code: design.code,
    headline: design.heading ?? { en: menu?.org.name ?? title, ar: menu?.org.nameAr ?? undefined },
    body: design.description,
    products: products.map((p) => ({ ...p, currency: menu?.org.currency ?? 'EGP' })),
  } }} locale={locale} title={title} />;
}
