import { describe, it, expect, afterEach } from 'vitest';
import '../../src/index.js';
import type { FlexTable } from '../../src/flex-table.js';
import type { ColumnDefinition } from '../../src/models/types.js';

/**
 * Column widths that the table works out itself: a column without `width` sizes to its content, and `grow` columns
 * share the width the others leave empty. Measured from the drawn cells — jsdom lays nothing out.
 */

let table: FlexTable;
afterEach(() => table?.remove());

const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await table.updateComplete;
    await new Promise((r) => setTimeout(r, 40));
  }
};

async function mount(columns: ColumnDefinition[], data: Record<string, unknown>[], width = 900) {
  table = document.createElement('flex-table') as FlexTable;
  table.style.display = 'block';
  table.style.width = `${width}px`;
  table.style.height = '300px';
  document.body.appendChild(table);
  table.columns = columns;
  table.data = data;
  await settle();
}

const header = (key: string) => {
  const i = table.columns.findIndex((c) => c.key === key);
  return table.shadowRoot!.querySelector<HTMLElement>(`.ft-header-cell[data-col-index="${i}"]`)!;
};
const width = (key: string) => header(key).getBoundingClientRect().width;
const bodyCells = (key: string) => {
  const i = table.columns.findIndex((c) => c.key === key);
  return [...table.shadowRoot!.querySelectorAll<HTMLElement>(`.ft-cell[data-col-index="${i}"]`)];
};

const rows = [
  { id: 1, account: '068801-04-386512 국민(일반)', bank: 'KB' },
  { id: 2, account: '068801-04-386599 국민(교회)', bank: 'KB' },
];

describe('flex-table — column widths it works out', () => {
  it('a column without `width` shows its widest value unclipped, and a short one is narrower than the old 120px', async () => {
    await mount([{ key: 'id', label: '#' }, { key: 'account', label: 'Account' }, { key: 'bank', label: 'Bank' }], rows);
    for (const cell of bodyCells('account')) expect(cell.scrollWidth).toBeLessThanOrEqual(cell.clientWidth);
    expect(width('account')).toBeGreaterThan(120);
    expect(width('id')).toBeLessThan(120);
  });

  it('a declared `width` is kept, and a measured width does not move when the data changes', async () => {
    await mount([{ key: 'id', label: '#', width: 200 }, { key: 'account', label: 'Account' }], rows);
    expect(width('id')).toBe(200);
    const before = width('account');
    table.data = [{ id: 3, account: 'x' }];
    await settle();
    expect(width('account')).toBe(before);
  });

  describe('a web font that arrives after the first measurement', () => {
    // Every Latin glyph of the test font is 1.1em wide — wider than any fallback.
    let seq = 0;
    let style: HTMLStyleElement;
    const useFont = (ms: number) => {
      const family = `late-font-${++seq}`;
      style = document.createElement('style');
      style.textContent = `@font-face { font-family: '${family}'; src: url('/slow-font.ttf?ms=${ms}&n=${seq}'); font-display: swap; }
        flex-table { font-family: '${family}', sans-serif; --u-font-base: '${family}', sans-serif; }`;
      return () => document.head.appendChild(style);
    };
    const arrived = async () => {
      await new Promise((r) => document.fonts.addEventListener('loading', r, { once: true }));
      await document.fonts.ready;
      await settle();
    };
    const clipped = (key: string) => bodyCells(key).filter((c) => c.scrollWidth > c.clientWidth).length;
    afterEach(() => style?.remove());

    it('widens the measured column, so the value is not cut', async () => {
      useFont(600)();
      const done = arrived();
      await mount([{ key: 'id', label: '#', width: 60 }, { key: 'code', label: 'Code' }], [{ id: 1, code: '068801-04-3125' }]);
      const before = width('code');
      await done;
      expect(width('code')).toBeGreaterThan(before);
      expect(clipped('code')).toBe(0);
      expect(width('id')).toBe(60);
    });

    it('a font declared only after the measurement counts too', async () => {
      await mount([{ key: 'code', label: 'Code' }], [{ code: '068801-04-3125' }]);
      const before = width('code');
      const done = arrived();
      useFont(0)();
      await done;
      expect(width('code')).toBeGreaterThan(before);
      expect(clipped('code')).toBe(0);
    });

    it('rows replaced while the font was loading are measured when it arrives', async () => {
      useFont(800)();
      const done = arrived();
      await mount([{ key: 'code', label: 'Code' }], [{ code: 'a' }]);
      table.data = [{ code: '068801-04' }];
      await done;
      expect(clipped('code')).toBe(0);
    });

    it('data that came after the measurement still does not move the column when another font arrives', async () => {
      await mount([{ key: 'code', label: 'Code' }], [{ code: 'abc' }]);
      const before = width('code');
      table.data = [{ code: '068801-04-3125' }];
      await settle();
      const done = arrived();
      useFont(0)();
      await done;
      expect(width('code')).toBe(before);
    });

    it('a width the user set is kept', async () => {
      useFont(600)();
      const done = arrived();
      await mount([{ key: 'code', label: 'Code' }], [{ code: '068801-04-3125' }]);
      table.applyViewState({ columns: [{ key: 'code', width: 90, hidden: false, pinned: null }] });
      await done;
      expect(width('code')).toBe(90);
    });

    it('a font that arrived while the table was out of the page is picked up when it comes back', async () => {
      useFont(500)();
      const done = arrived();
      await mount([{ key: 'code', label: 'Code' }], [{ code: '068801-04-3125' }]);
      table.remove();
      await done;
      document.body.appendChild(table);
      await settle();
      expect(clipped('code')).toBe(0);
    });
  });

  it('a long value is capped at 320px and cut, not the table', async () => {
    await mount([{ key: 'note', label: 'Note' }], [{ note: 'word '.repeat(200) }]);
    expect(width('note')).toBe(320);
  });

  it('`grow` columns fill the spare width in proportion; the others keep theirs', async () => {
    await mount(
      [{ key: 'a', label: 'A', width: 100 }, { key: 'b', label: 'B', width: 100, grow: 1 }, { key: 'c', label: 'C', width: 100, grow: 3 }],
      [{ a: 1, b: 2, c: 3 }],
      700,
    );
    const total = table.clientWidth;
    expect(width('a')).toBe(100);
    expect(width('b') + width('c')).toBe(total - 100);
    expect(Math.abs((width('c') - 100) - 3 * (width('b') - 100))).toBeLessThanOrEqual(3);
    const base = table.shadowRoot!.querySelector<HTMLElement>('[part="base"]')!;
    expect(base.scrollWidth).toBeLessThanOrEqual(base.clientWidth);
  });

  it('a `grow` column the user resizes keeps that width and stops growing', async () => {
    await mount([{ key: 'a', label: 'A', width: 100, grow: 1 }, { key: 'b', label: 'B', width: 100, grow: 1 }], [{ a: 1, b: 2 }], 700);
    const grownA = width('a');
    expect(grownA).toBeGreaterThan(100);
    table.applyViewState({ columns: [{ key: 'a', width: 150, hidden: false, pinned: null }] });
    await settle();
    expect(width('a')).toBe(150);
    expect(width('b')).toBe(table.clientWidth - 150);
  });

  it('auto-fit narrows a column that is wider than its content', async () => {
    await mount([{ key: 'id', label: '#', width: 300 }], rows);
    header('id').querySelector<HTMLElement>('.ft-resize-handle')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true }));
    await settle();
    expect(width('id')).toBeLessThan(120);
  });
});
