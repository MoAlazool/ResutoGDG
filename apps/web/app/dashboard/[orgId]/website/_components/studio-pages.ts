import type { StudioPage } from './types';

export const GUEST_SECTIONS = ['page-intro', 'page-discovery', 'page-catalogue'] as const;
export type GuestSection = (typeof GUEST_SECTIONS)[number];

export function studioPagePath(home: string, page: StudioPage) {
  if (page === 'home') return home;
  const slug = home.replace(/^\/r\//, '');
  return `/${page === 'menu' ? 'm' : 'order'}/${slug}`;
}
