import { describe, expect, it } from 'vitest';
import { GET } from '@/app/api/studio/site-messages/route';
import { GUEST_SECTIONS, studioPagePath } from './studio-pages';

describe('Studio guest pages', () => {
  it('opens the selected public page instead of the homepage', () => {
    const home = '/r/the-olive-room';
    expect(studioPagePath(home, 'home')).toBe(home);
    expect(studioPagePath(home, 'menu')).toBe('/m/the-olive-room');
    expect(studioPagePath(home, 'order')).toBe('/order/the-olive-room');
  });

  it('has a distinct selection for each area of a guest page', () => {
    expect(new Set(GUEST_SECTIONS).size).toBe(3);
  });

  it('serves translated intro and catalogue labels in both canvas languages', async () => {
    const response = GET();
    const messages = await response.json();
    for (const key of ['core.guest.menuOnly.title', 'core.guest.cover.title', 'core.guest.search', 'core.guest.allItems', 'core.guest.dish.vegetarian']) {
      expect(messages.ar[key]).toMatch(/[\u0600-\u06ff]/);
      expect(messages.en[key]).toMatch(/[A-Za-z]/);
      expect(messages.en[key]).not.toBe(key);
    }
    expect(response.headers.get('cache-control')).toContain('must-revalidate');
  });
});
