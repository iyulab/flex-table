import { describe, it, expect, afterEach } from 'vitest';
import '../../src/index.js';
import type { FlexTable } from '../../src/flex-table.js';
import { axTree } from './ax.js';

/**
 * The sort mark in a header — drawn from tokens, and not part of the header's name.
 *
 * What is drawn is a pseudo-element's content: only a browser computes it.
 */

let el: FlexTable;
afterEach(() => { el?.remove(); document.body.querySelectorAll('style[data-t]').forEach((s) => s.remove()); });

async function mount(direction: 'asc' | 'desc'): Promise<HTMLElement> {
  el = document.createElement('flex-table') as FlexTable;
  el.setAttribute('aria-label', 'Orders');
  el.style.cssText = 'display:block;width:400px;height:200px';
  document.body.appendChild(el);
  el.columns = [{ key: 'due', label: 'Due', width: 160, sortable: true }, { key: 'b', label: 'B', width: 160 }];
  el.data = [{ due: 1, b: 'x' }, { due: 2, b: 'y' }];
  el.sortCriteria = [{ key: 'due', direction }];
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 80));
  return el.shadowRoot!.querySelector<HTMLElement>('.ft-sort-indicator')!;
}
const drawn = (mark: HTMLElement) => getComputedStyle(mark, '::before').content.replace(/^"|"$/g, '');

describe('flex-table — the sort mark', () => {
  it('draws ▲ and ▼ by default', async () => {
    expect(drawn(await mount('asc'))).toBe('▲');
    el.remove();
    expect(drawn(await mount('desc'))).toBe('▼');
  });

  it('draws the marks a theme gives', async () => {
    const style = document.createElement('style');
    style.dataset.t = '';
    style.textContent = `flex-table { --ft-sort-asc-mark: '↑'; --ft-sort-desc-mark: '↓'; }`;
    document.head.appendChild(style);
    expect(drawn(await mount('asc'))).toBe('↑');
    el.remove();
    expect(drawn(await mount('desc'))).toBe('↓');
  });

  it('the mark is not in the header\'s name — aria-sort says the direction', async () => {
    await mount('asc');
    const head = (await axTree()).find((n) => !n.ignored && n.role?.value === 'columnheader' && String(n.name?.value).startsWith('Due'))!;
    // The name also carries the column menu button's label; what matters here is that no mark is in it.
    expect(String(head.name?.value)).not.toMatch(/[▲▼↑↓]/);
    expect(el.shadowRoot!.querySelector('.ft-header-cell[data-col-index="0"]')!.getAttribute('aria-sort')).toBe('ascending');
  });
});
