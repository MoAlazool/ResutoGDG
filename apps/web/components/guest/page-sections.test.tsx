import type { GuestPageDesign, PublicMenu } from '@resuto/contracts';
import { guestPageDesign } from '@resuto/contracts';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MenuBrowser, type Cart } from './menu';
import { guestPageSections } from './page-sections';

vi.mock('@/lib/i18n/client', () => ({ useT: () => ({ locale: 'en', t: (key: string) => key }) }));

const customId = '391fdc6c-54c9-4147-bb39-49c074203423';
const design: GuestPageDesign = { sections: [
  { id: 'page-discovery', visible: false },
  { id: customId, visible: true, title: { en: 'Today’s special' } },
  { id: 'page-catalogue', visible: true },
  { id: 'page-intro', visible: true },
] };
const cart: Cart = { items: [], count: 0, add() {}, addMany() {}, setQty() {}, clear() {}, lines: () => [] };
const menu = { org: { name: 'Demo', currency: 'EGP' }, categories: [] } as unknown as PublicMenu;
const render = (previewSections: boolean) => renderToStaticMarkup(<MenuBrowser menu={menu} cart={cart} onOpen={() => undefined}
  ordering={false} intro={<h1>Demo introduction</h1>} design={design} designPage="menu" previewSections={previewSections} />);

describe('Studio guest sections', () => {
  it('preserves the three original sections for existing pages and validates unique section IDs', () => {
    expect(guestPageSections().map((item) => item.id)).toEqual(['page-intro', 'page-discovery', 'page-catalogue']);
    expect(guestPageDesign.safeParse(design).success).toBe(true);
    expect(guestPageDesign.safeParse({ sections: [design.sections![0], ...design.sections!] }).success).toBe(false);
  });

  it('renders the saved order, omits hidden controls publicly, and leaves hidden sections selectable in preview', () => {
    const live = render(false);
    const preview = render(true);
    expect(live).not.toContain('type="search"');
    expect(live).not.toContain('studio.site.hiddenSection');
    expect(live).toContain('Today’s special');
    expect(live.indexOf('Today’s special')).toBeLessThan(live.indexOf('gx-grid'));
    expect(live.indexOf('gx-grid')).toBeLessThan(live.indexOf('Demo introduction'));
    expect(preview).toContain('data-sid="page-discovery"');
    expect(preview).toContain('studio.site.hiddenSection');
    expect(preview).toContain(`data-sid="${customId}"`);
  });
});
