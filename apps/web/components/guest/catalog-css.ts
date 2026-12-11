import { parse } from 'postcss';
import type { GuestPageKind } from '@resuto/contracts';

const selectors = new Set(['.gx-grid', '.gx-dish', '.gx-photo-btn', '.gx-dish-body', '.gx-dish-name', '.gx-dish-name h3', '.gx-dish-body p', '.gx-dish-foot', '.gx-price', '.gx-add']);
const properties = new Set([
  'align-items', 'aspect-ratio', 'background-color', 'border', 'border-color', 'border-radius', 'border-style', 'border-width',
  'box-shadow', 'color', 'display', 'flex-direction', 'font-family', 'font-size', 'font-weight', 'gap', 'grid-template-columns',
  'justify-content', 'letter-spacing', 'line-height', 'margin', 'margin-block', 'margin-inline', 'max-width',
  'padding', 'padding-block', 'padding-inline', 'text-align', 'text-decoration', 'text-transform',
]);
const mediaQuery = /^\(\s*(min|max)-width\s*:\s*[1-9][0-9]{1,3}px\s*\)$/;
const cssValue = /^[\w#.,% ()+\-/*]+$/;

/** Restricted catalogue-only CSS. Rebuild each rule from validated tokens before inserting it on a guest page. */
export function compileCatalogCss(source: string, page: GuestPageKind): string | null {
  try {
    const root = parse(source);
    const scope = `.gx-grid[data-studio-page="${page}"]`;
    function rules(nodes: typeof root.nodes, allowMedia: boolean): string {
      return nodes.map((node) => {
        if (node.type === 'comment') return '';
        if (node.type === 'atrule' && allowMedia && node.name === 'media' && mediaQuery.test(node.params) && node.nodes) {
          return `@media ${node.params}{${rules(node.nodes, false)}}`;
        }
        if (node.type !== 'rule') throw new Error('Unsupported rule');
        const targets = node.selectors.map((selector) => {
          if (!selectors.has(selector)) throw new Error('Unsupported selector');
          return selector === '.gx-grid' ? scope : `${scope} ${selector}`;
        });
        const declarations = node.nodes.map((entry) => {
          if (entry.type === 'comment') return '';
          if (entry.type !== 'decl' || !properties.has(entry.prop) || !cssValue.test(entry.value) ||
              /(?:url|image|src)\s*\(/i.test(entry.value) || entry.value.includes('/*') || entry.important) {
            throw new Error('Unsupported declaration');
          }
          return `${entry.prop}:${entry.value};`;
        });
        return `${targets.join(',')}{${declarations.join('')}}`;
      }).join('');
    }
    return rules(root.nodes, true);
  } catch {
    return null;
  }
}
