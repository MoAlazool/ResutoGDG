import type { Role } from '@resuto/contracts';

export type ConsentTool = {
  name: string; title: string; titleAr: string; readOnly: boolean; sensitive: boolean;
  available: boolean; entitled: boolean; roles: Role[];
};

export function consentTools(catalog: ConsentTool[], requested: string[], role: Role) {
  const allowed = new Set(requested);
  return catalog.filter((tool) => allowed.has(tool.name) && tool.available && tool.entitled && tool.roles.includes(role));
}

