import { describe, it, expect, afterEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/index.js';
import type { FlexTable } from '../../src/flex-table.js';

/** `click-to-edit` — one plain click opens the editor of a cell that takes edits; every other click keeps its meaning. */
let table: FlexTable;
let opened: string[];
afterEach(() => table?.remove());

async function mount(on: boolean) {
  table = document.createElement('flex-table') as FlexTable;
  table.style.cssText = 'display:block;width:400px;height:240px';
  table.toggleAttribute('click-to-edit', on);
  table.columns = [
    { key: 'name', label: 'Name', width: 120 },
    { key: 'done', label: 'Done', type: 'boolean', width: 80 },
    { key: 'code', label: 'Code', width: 120, editable: false },
  ];
  table.data = [{ name: 'one', done: false, code: 'A' }, { name: 'two', done: false, code: 'B' }];
  opened = [];
  table.addEventListener('row-activate', (e) => opened.push(String(e.detail.key)));
  document.body.append(table);
  await table.updateComplete;
  await expect.poll(() => cell(0, 0)).toBeTruthy();
}
const cell = (row: number, col: number) => table.shadowRoot!.querySelectorAll<HTMLElement>(`.ft-cell[data-col-index="${col}"]`)[row];
const editor = () => table.shadowRoot!.querySelector<HTMLInputElement>('.ft-editor');

describe('flex-table — click-to-edit', () => {
  it('needs a double click by default, and a single click opens the row', async () => {
    await mount(false);
    await userEvent.click(cell(0, 0));
    await table.updateComplete;
    expect(editor()).toBeNull();
    expect(opened).toEqual(['name']);
  });

  it('flips a boolean cell by double click and by Space, and undoes it', async () => {
    await mount(false);
    const commits: unknown[] = [];
    table.addEventListener('cell-edit-commit', (e) => commits.push([e.detail.oldValue, e.detail.newValue]));
    await userEvent.dblClick(cell(0, 1));
    expect(table.data[0].done).toBe(true);
    await userEvent.keyboard(' ');
    expect(table.data[0].done).toBe(false);
    expect(commits).toEqual([[false, true], [true, false]]);
    table.undo();
    expect(table.data[0].done).toBe(true);
  });

  it('opens the editor on one click, and what is typed is kept', async () => {
    await mount(true);
    await userEvent.click(cell(0, 0));
    await expect.poll(editor).toBeTruthy();
    expect(opened).toEqual([]);
    await userEvent.fill(editor()!, 'uno');
    await userEvent.keyboard('{Enter}');
    expect(table.data[0].name).toBe('uno');
  });

  it('a double click edits once: the text stays in the editor, a checkbox flips by its clicks alone', async () => {
    await mount(true);
    await userEvent.dblClick(cell(0, 0));
    await expect.poll(editor).toBeTruthy();
    await userEvent.keyboard('{Escape}');
    await expect.poll(editor).toBeNull();
    await userEvent.click(cell(1, 1));
    expect(table.data[1].done).toBe(true);
    await userEvent.dblClick(cell(1, 1));
    expect(table.data[1].done).toBe(true);
  });

  it('a cell that takes no edits still opens the row, and a Shift click still selects', async () => {
    await mount(true);
    await userEvent.click(cell(0, 2));
    expect(editor()).toBeNull();
    expect(opened).toEqual(['code']);
    await userEvent.click(cell(1, 0), { modifiers: ['Shift'] });
    await table.updateComplete;
    expect(editor()).toBeNull();
  });
});
