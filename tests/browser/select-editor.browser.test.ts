import { describe, it, expect, afterEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/index.js';
import type { FlexTable } from '../../src/flex-table.js';
import type { ColumnDefinition } from '../../src/models/types.js';

/**
 * The `select` cell editor is the browser's `<select>`. A cell whose value no option holds — an empty
 * cell above all — starts with nothing chosen: opening the editor and leaving it must not write the
 * first option, and every option, the first one included, can be picked.
 */
let table: FlexTable;
const commits: unknown[] = [];

afterEach(() => document.body.replaceChildren());

const settle = async () => {
  await table.updateComplete;
  await new Promise((r) => setTimeout(r, 80));
};

async function editing(value: unknown, options: ColumnDefinition['options'] = ['Yes', 'No']) {
  commits.length = 0;
  table = document.createElement('flex-table') as FlexTable;
  table.style.display = 'block';
  table.style.width = '300px';
  table.style.height = '200px';
  const outside = document.createElement('button');
  outside.textContent = 'outside';
  document.body.append(table, outside);
  table.editable = true;
  table.columns = [{ key: 'on', label: 'On', type: 'select', options, editable: true, width: 160 }];
  table.data = [{ on: value }, { on: 'No' }];
  table.addEventListener('cell-edit-commit', (e) => commits.push((e as CustomEvent).detail.newValue));
  await table.updateComplete;
  await new Promise((r) => setTimeout(r, 120));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const any = table as any;
  any._selection.setActive(0, 0);
  any._syncActiveCell();
  any._startEdit();
  await settle();
  expect(editor(), 'precondition: editing').not.toBeNull();
}

const editor = () => table.shadowRoot!.querySelector<HTMLSelectElement>('select.ft-editor');
const leave = async () => {
  await userEvent.click(document.querySelector('button')!);
  await settle();
};

describe('flex-table — select editor', () => {
  for (const empty of [null, undefined, '', 'Maybe']) {
    it(`leaving an untouched editor keeps a cell holding ${JSON.stringify(empty) ?? 'undefined'}`, async () => {
      await editing(empty);
      expect(editor()!.value === '' || editor()!.value === empty, `shows nothing of its own (${editor()!.value})`).toBe(true);
      await leave();
      expect(table.data[0].on).toBe(empty);
      expect(commits).toEqual([]);
    });
  }

  it('Enter on an untouched empty cell writes nothing', async () => {
    await editing(null);
    editor()!.focus();
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(table.data[0].on).toBeNull();
    expect(commits).toEqual([]);
  });

  it('the first option can be picked for an empty cell', async () => {
    await editing(null);
    await userEvent.selectOptions(editor()!, 'Yes');
    await settle();
    expect(table.data[0].on).toBe('Yes');
    expect(commits).toEqual(['Yes']);
  });

  it('a choice among object options stores that option value, with its type', async () => {
    await editing(1, [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }]);
    await userEvent.selectOptions(editor()!, '2');
    await settle();
    expect(table.data[0].on).toBe(2);
  });

  it('leaving an untouched editor keeps a text value under a number option as it was', async () => {
    await editing('2', [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }]);
    expect(editor()!.value).toBe('2');
    await leave();
    expect(table.data[0].on).toBe('2');
    expect(commits).toEqual([]);
  });

  it('NEGATIVE leaving an untouched editor keeps the value an option holds', async () => {
    await editing('No');
    expect(editor()!.value).toBe('No');
    await leave();
    expect(table.data[0].on).toBe('No');
  });
});
