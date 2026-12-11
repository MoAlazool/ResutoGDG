import type { GuestPageDesign, GuestPageSection } from '@resuto/contracts';
import { GUEST_PAGE_BUILTINS } from '@resuto/contracts/lite';

export function guestPageSections(design?: GuestPageDesign): GuestPageSection[] {
  return design?.sections ?? GUEST_PAGE_BUILTINS.map((id) => ({ id, visible: true }));
}
