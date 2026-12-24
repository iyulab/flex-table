import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import '../../src/index.js';
import type { FlexTable } from '../../src/flex-table.js';

/**
 * A page whose policy refuses inline style attributes (`style-src 'self'`) still gets a table with its rows, columns and popups in place: moving values are
 * set as the `style` property (`.style=${…}` in a template), since a `style=` attribute is refused. The policy is added by a
 * `<meta>` for attributes only, because the test runner itself adds `<style>` elements.
 */
const violations: string[] = [];
const settle = () => new Promise((r) => setTimeout(r, 150));

beforeAll(() => {
  const meta = document.createElement('meta');
  meta.httpEquiv = 'Content-Security-Policy';
  meta.content = "style-src-attr 'none'";
  document.head.append(meta);
  document.addEventListener('securitypolicyviolation', (e) => violations.push(`${e.effectiveDirective} ${e.sample}`));
});
afterEach(() => { document.body.replaceChildren(); violations.length = 0; });

async function mount(props: Partial<FlexTable> = {}): Promise<{ el: FlexTable; root: ShadowRoot }> {
  const el = document.createElement('flex-table') as FlexTable;
  el.style.cssText = 'display: block; width: 390px; height: 300px';
  document.body.append(el);
  Object.assign(el, {
    layout: 'table',
    columns: [
      { key: 'a', label: 'A', width: 120, pinned: 'left', description: 'What A is' },
      { key: 'b', label: 'B', width: 150 },
      { key: 'c', label: 'C', width: 150, type: 'number' },
    ],
    data: Array.from({ length: 40 }, (_, i) => ({ _id: String(i), a: `a${i}`, b: i % 2 ? 'odd' : 'even', c: i })),
    ...props,
  });
  await settle();
  return { el, root: el.shadowRoot! };
}
const find = (root: ShadowRoot, selector: string) => {
  const el = root.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`no ${selector}`);
  return el;
};

describe('the table writes no inline style attribute', () => {
  it('⚪the policy is on: a style attribute is refused and reported', async () => {
    document.body.innerHTML = '<p style="color: red">x</p>';
    await settle();
    expect(violations.length).toBe(1);
  });

  it('🔴rows, pinned column, frozen rows, footer, check boxes and row numbers', async () => {
    const { root } = await mount({ selectable: true, showRowNumbers: true, frozenRows: 2, footerData: { a: 'Sum', c: 780 }, showFilters: true });
    expect(violations).toEqual([]);
    const rows = [...root.querySelectorAll<HTMLElement>('.ft-body .ft-row')].map((r) => r.getBoundingClientRect().top);
    expect(new Set(rows).size).toBe(rows.length);
    expect(rows.length).toBeGreaterThan(3);
    find(root, '.ft-frozen-rows');
    find(root, '.ft-footer');
  });

  it('grouped rows', async () => {
    await mount({ groupBy: { key: 'b' } as unknown as FlexTable['groupBy'] });
    expect(violations).toEqual([]);
  });

  it('cards', async () => {
    await mount({ layout: 'cards' });
    expect(violations).toEqual([]);
  });

  it('menus open where they were asked for', async () => {
    const { root } = await mount({ showContextMenu: true });
    const cell = find(root, '.ft-body .ft-cell');
    const r = cell.getBoundingClientRect();
    cell.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, composed: true, cancelable: true, clientX: r.left + 20, clientY: r.top + 10 }));
    await settle();
    expect(violations).toEqual([]);
    const menu = find(root, '[role="menu"]');
    expect(getComputedStyle(menu).position).toBe('fixed');
    expect(menu.getBoundingClientRect().left).toBeCloseTo(r.left + 20, 0);
  });
});
