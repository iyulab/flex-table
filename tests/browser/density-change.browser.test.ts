import { describe, it, expect, afterEach } from 'vitest';
import '../../src/index.js';
import type { FlexTable } from '../../src/flex-table.js';

/**
 * An application switches density by one attribute on the root, and the tokens the table reads change with it. Rows are
 * placed by `index × rowHeight`, so a table that read the token once kept the old rows until it was mounted again.
 */
let table: FlexTable;
let sheet: HTMLStyleElement;
afterEach(() => {
  table?.remove();
  sheet?.remove();
  document.documentElement.removeAttribute('data-density');
});

const frames = async () => {
  for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(() => r(undefined)));
  await table.updateComplete;
};

async function mount(css: string, setup: (t: FlexTable) => void = () => {}) {
  sheet = document.createElement('style');
  sheet.textContent = css;
  document.head.append(sheet);
  table = document.createElement('flex-table') as FlexTable;
  table.style.cssText = 'display:block;width:400px;height:300px';
  table.columns = [{ key: 'n', label: 'N' }];
  table.data = Array.from({ length: 200 }, (_, n) => ({ _id: n, n: `row ${n}` }));
  setup(table);
  document.body.append(table);
  await frames();
}

const ROWS = `
  flex-table { --ft-row-height: var(--row, 44px); }
  :root[data-density="field"] { --row: 56px; }
`;
const cell = (text: string) =>
  [...table.shadowRoot!.querySelectorAll<HTMLElement>('[role=gridcell]')].find((c) => c.textContent!.trim() === text)!;
const height = (text: string) => cell(text).getBoundingClientRect().height;
const base = () => table.shadowRoot!.querySelector<HTMLElement>('.ft-base')!;

describe('density tokens that change after the table is drawn', () => {
  it('🔴the rows take the new --ft-row-height, and go back with it', async () => {
    await mount(ROWS);
    expect(height('row 1')).toBe(44);

    document.documentElement.dataset.density = 'field';
    await frames();
    expect(table.rowHeight).toBe(56);
    expect(height('row 1')).toBe(56);
    expect(cell('row 2').getBoundingClientRect().top - cell('row 1').getBoundingClientRect().top).toBe(56);

    document.documentElement.removeAttribute('data-density');
    await frames();
    expect(height('row 1')).toBe(44);
  });

  it('🔴the row in view stays in view', async () => {
    await mount(ROWS);
    base().scrollTop = 100 * 44;
    await frames();
    document.documentElement.dataset.density = 'field';
    await frames();
    expect(base().scrollTop).toBe(100 * 56);
  });

  it('🔴--u-target-size widens the checkbox column even where the rows are already taller', async () => {
    await mount(':root[data-density="field"] { --u-target-size: 48px; }', (t) => { t.rowHeight = 60; t.selectable = true; });
    const width = () => cell('row 1').getBoundingClientRect().left - table.getBoundingClientRect().left;
    const before = width();
    document.documentElement.dataset.density = 'field';
    await frames();
    expect(Math.round(width() - before)).toBe(48 - 36);
  });

  it('a table moved out of the page meets the density of the place it returns to', async () => {
    await mount(ROWS);
    table.remove();
    document.documentElement.dataset.density = 'field';
    document.body.append(table);
    await frames();
    expect(height('row 1')).toBe(56);
  });

  it('an explicit rowHeight still wins', async () => {
    await mount(ROWS, (t) => { t.rowHeight = 30; });
    document.documentElement.dataset.density = 'field';
    await frames();
    expect(height('row 1')).toBe(30);
  });

  it('the element that watches the tokens takes no room and is not scrolled to', async () => {
    await mount('flex-table { --ft-row-height: 900px; }', (t) => { t.data = []; });
    expect(table.getBoundingClientRect().height).toBe(300);
    const probe = table.shadowRoot!.querySelector<HTMLElement>('.ft-density-probe')!;
    const size = () => [document.documentElement.scrollHeight, table.scrollHeight, base().scrollHeight];
    const withProbe = size();
    expect(probe.getBoundingClientRect().height).toBe(900);
    probe.style.display = 'none';
    expect(withProbe).toEqual(size());
  });
});
