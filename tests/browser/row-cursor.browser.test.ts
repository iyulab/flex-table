import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/index.js';
import type { FlexTable } from '../../src/flex-table.js';

/**
 * `cursor="row"` — the list reading of the grid: the whole row is marked, Up/Down move it, Space ticks it,
 * Shift+Up/Down tick the rows passed over, and `moveCursorTo(id)` puts it on a row. Driven with real clicks and
 * keys; what is marked is read from computed styles.
 */

let table: FlexTable;

function mount(cursor: 'cell' | 'row' = 'row'): FlexTable {
  const el = document.createElement('flex-table') as FlexTable;
  el.style.display = 'block';
  el.style.width = '400px';
  el.style.height = '300px';
  el.rowHeight = 30;
  el.editable = false;
  el.selectable = true;
  el.rowKey = 'id';
  el.cursor = cursor;
  document.body.appendChild(el);
  el.columns = [{ key: 'id', label: 'ID', width: 120 }, { key: 'name', label: 'Name', width: 160 }];
  el.data = Array.from({ length: 60 }, (_, i) => ({ id: `r${i}`, name: `Row ${i}` }));
  return el;
}

async function settle(el: FlexTable): Promise<void> {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 100));
  await el.updateComplete;
}

const row = (i: number) => table.shadowRoot!.querySelector<HTMLElement>(`.ft-body .ft-row[data-row="${i}"]`)!;
const cell = (i: number, c = 1) => row(i).querySelector<HTMLElement>(`.ft-cell[data-col-index="${c}"]`)!;
const ids = () => table.getSelectedRows().map((r) => r.id);

beforeEach(async () => { window.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 100)); });
afterEach(() => table?.remove());

describe('cursor="row"', () => {
  it('marks the whole row and draws no cell ring', async () => {
    table = mount();
    await settle(table);
    await userEvent.click(cell(2));
    await settle(table);
    expect(row(2).classList.contains('ft-row-current')).toBe(true);
    expect(getComputedStyle(cell(2)).outlineStyle).toBe('none');
    // both cells of the row carry the mark, the row above does not
    const marked = getComputedStyle(cell(2, 0)).backgroundColor;
    expect(getComputedStyle(cell(2, 1)).backgroundColor).toBe(marked);
    expect(getComputedStyle(cell(1, 0)).backgroundColor).not.toBe(marked);
  });

  it('cursor="cell" keeps the ring on one cell and marks no row', async () => {
    table = mount('cell');
    await settle(table);
    await userEvent.click(cell(2));
    await settle(table);
    expect(row(2).classList.contains('ft-row-current')).toBe(false);
    expect(getComputedStyle(cell(2)).outlineStyle).toBe('solid');
  });

  it('Up and Down move it and tell which row; Left and Right move nothing', async () => {
    table = mount();
    await settle(table);
    const seen: Array<string | null> = [];
    table.addEventListener('cell-select', (e) => seen.push((e as CustomEvent<{ id: string } | null>).detail?.id ?? null));
    await userEvent.click(cell(0));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}{ArrowLeft}{ArrowUp}');
    await settle(table);
    expect(table.activeCell?.row).toBe(1);
    expect(seen).toEqual(['r0', 'r1', 'r2', 'r1']);
    expect(row(1).classList.contains('ft-row-current')).toBe(true);
  });

  it('End and Home go to the ends of the list, PageDown and PageUp a screenful — the row is drawn and the focus stays', async () => {
    table = mount();
    await settle(table);
    const seen: Array<string | null> = [];
    table.addEventListener('cell-select', (e) => seen.push((e as CustomEvent<{ id: string } | null>).detail?.id ?? null));
    await userEvent.click(cell(0));
    await userEvent.keyboard('{End}');
    await settle(table);
    expect(table.activeCell?.row).toBe(59);
    expect(row(59).classList.contains('ft-row-current')).toBe(true);
    expect(document.activeElement).toBe(table);
    await userEvent.keyboard('{Home}');
    await settle(table);
    expect(table.activeCell?.row).toBe(0);
    await userEvent.keyboard('{PageDown}');
    await settle(table);
    const page = table.activeCell!.row;
    expect(page).toBeGreaterThan(3);
    expect(page).toBeLessThan(10);
    expect(row(page).getBoundingClientRect().bottom).toBeLessThanOrEqual(table.getBoundingClientRect().bottom + 1);
    await userEvent.keyboard('{PageUp}');
    await settle(table);
    expect(table.activeCell?.row).toBe(0);
    expect(seen).toEqual(['r0', 'r59', 'r0', `r${page}`, 'r0']);
  });

  it('the cursor keeps its tint on a ticked row; a ticked row without the cursor keeps the selection tint', async () => {
    table = mount();
    table.style.setProperty('--ft-current-row-bg', 'rgb(10, 20, 30)');
    table.style.setProperty('--ft-selection-bg', 'rgb(200, 210, 220)');
    await settle(table);
    await userEvent.click(cell(0));
    await userEvent.keyboard(' {ArrowDown} ');
    await settle(table);
    expect(ids()).toEqual(['r0', 'r1']);
    expect(getComputedStyle(cell(1)).backgroundColor).toBe('rgb(10, 20, 30)');
    expect(getComputedStyle(cell(0)).backgroundColor).toBe('rgb(200, 210, 220)');
  });

  it('Space ticks the row under the cursor; Shift+Down ticks the rows passed over', async () => {
    table = mount();
    await settle(table);
    await userEvent.click(cell(3));
    await userEvent.keyboard(' ');
    await settle(table);
    expect(ids()).toEqual(['r3']);
    await userEvent.keyboard(' ');
    await settle(table);
    expect(ids()).toEqual([]);
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
    await settle(table);
    expect(ids()).toEqual(['r3', 'r4', 'r5']);
    expect(table.activeCell?.row).toBe(5);
    // a row cursor shows no cell range
    expect(table.shadowRoot!.querySelectorAll('.ft-cell.ft-selected')).toHaveLength(0);
  });

  it('with a cell cursor Space alone ticks nothing', async () => {
    table = mount('cell');
    await settle(table);
    await userEvent.click(cell(3));
    await userEvent.keyboard(' ');
    await settle(table);
    expect(ids()).toEqual([]);
  });

  it('moveCursorTo puts it on a row, scrolls it into view and tells which', async () => {
    table = mount();
    await settle(table);
    const seen: Array<string | null> = [];
    table.addEventListener('cell-select', (e) => seen.push((e as CustomEvent<{ id: string } | null>).detail?.id ?? null));
    expect(table.moveCursorTo('r45')).toBe(true);
    await settle(table);
    expect(seen).toEqual(['r45']);
    // the row is drawn on the scroll event, which a busy machine may deliver late
    await expect.poll(() => row(45)).not.toBeNull();
    const box = row(45).getBoundingClientRect();
    const host = table.getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(host.top);
    expect(box.bottom).toBeLessThanOrEqual(host.bottom + 1);
    expect(row(45).classList.contains('ft-row-current')).toBe(true);
    expect(table.moveCursorTo('nope')).toBe(false);
    expect(table.moveCursorTo(null)).toBe(true);
    await settle(table);
    expect(table.activeCell).toBeNull();
    expect(seen).toEqual(['r45', null]);
  });

  it('Tab leaves the list — it is one stop, not one per cell', async () => {
    table = mount();
    const after = document.createElement('button');
    after.textContent = 'after';
    document.body.appendChild(after);
    try {
      await settle(table);
      await userEvent.click(cell(3));
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toBe(after);
      expect(row(3).classList.contains('ft-row-current'), 'the cursor stays where it was').toBe(true);
    } finally { after.remove(); }
  });

  it('Option+Tab leaves too — Safari stops at buttons only with it', async () => {
    table = mount();
    await settle(table);
    await userEvent.click(cell(1));
    const key = new KeyboardEvent('keydown', { key: 'Tab', altKey: true, bubbles: true, composed: true, cancelable: true });
    table.shadowRoot!.activeElement!.dispatchEvent(key);
    await settle(table);
    expect(key.defaultPrevented).toBe(false);
    expect(table.activeCell).toMatchObject({ row: 1, col: 1 });
  });

  it('with a cell cursor Tab goes to the next cell', async () => {
    table = mount('cell');
    await settle(table);
    await userEvent.click(cell(3, 0));
    await userEvent.keyboard('{Tab}');
    await settle(table);
    expect(table.activeCell).toEqual({ row: 3, col: 1 });
  });

  it('Shift+Tab leaves the list backwards', async () => {
    table = mount();
    const before = document.createElement('button');
    before.textContent = 'before';
    document.body.insertBefore(before, table);
    try {
      await settle(table);
      await userEvent.click(cell(3));
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      expect(document.activeElement).toBe(before);
    } finally { before.remove(); }
  });

  it('Tab passes through a list that has no cursor yet', async () => {
    table = mount();
    const before = document.createElement('button');
    const after = document.createElement('button');
    document.body.insertBefore(before, table);
    document.body.appendChild(after);
    try {
      await settle(table);
      before.focus();
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toBe(table);
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toBe(after);
    } finally { before.remove(); after.remove(); }
  });
});
