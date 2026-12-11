import type { StudioPage } from './types';

export { GUEST_PAGE_BUILTINS as GUEST_SECTIONS } from '@resuto/contracts/lite';

export function studioPagePath(home: string, page: StudioPage) {
  if (page === 'home') return home;
  const slug = home.replace(/^\/r\//, '');
  return `/${page === 'menu' ? 'm' : 'order'}/${slug}`;
}
