import { describe, it, expect, afterEach } from 'vitest';
import '../../src/index.js';
import type { FlexTable } from '../../src/flex-table.js';

/**
 * `slot="empty"` — what stands where the rows would be when there are none. Read from the layout: the slotted
 * element is drawn under the header, owns the space edge to edge, and gives way to rows when they arrive.
 */

let table: FlexTable;

function mount(slotted: boolean): FlexTable {
  const el = document.createElement('flex-table') as FlexTable;
  el.style.display = 'block';
  el.style.width = '400px';
  el.style.height = '300px';
  if (slotted) {
    const own = document.createElement('div');
    own.slot = 'empty';
    own.textContent = 'Nothing here yet';
    own.style.height = '80px';
    el.appendChild(own);
  }
  document.body.appendChild(el);
  el.columns = [{ key: 'id', label: 'ID', width: 120 }, { key: 'name', label: 'Name', width: 160 }];
  el.data = [];
  return el;
}

async function settle(el: FlexTable): Promise<void> {
  await el.updateComplete;
  await new Promise((r) => requestAnimationFrame(() => r(null)));
  await el.updateComplete;
}

afterEach(() => table?.remove());

describe('slot="empty"', () => {
  it('without it the table writes its one-line message', async () => {
    table = mount(false);
    await settle(table);
    const space = table.shadowRoot!.querySelector<HTMLElement>('.ft-empty')!;
    expect(space.textContent!.trim().length).toBeGreaterThan(0);
    expect(getComputedStyle(space).paddingTop).toBe('24px');
  });

  it('the slotted element stands under the header and owns the space edge to edge', async () => {
    table = mount(true);
    await settle(table);
    const own = table.querySelector<HTMLElement>('[slot="empty"]')!;
    const header = table.shadowRoot!.querySelector<HTMLElement>('.ft-header')!;
    const box = own.getBoundingClientRect(), head = header.getBoundingClientRect(), host = table.getBoundingClientRect();
    expect(head.height).toBeGreaterThan(0);
    expect(Math.round(box.top), 'right under the header').toBe(Math.round(head.bottom));
    expect(Math.round(box.left - host.left), 'no padding at the start').toBeLessThanOrEqual(1);
    expect(box.height).toBe(80);
  });

  it('gives way to rows when they arrive', async () => {
    table = mount(true);
    await settle(table);
    table.data = [{ id: 'a', name: 'A' }];
    await settle(table);
    expect(table.shadowRoot!.querySelector('.ft-empty')).toBeNull();
    expect(table.querySelector<HTMLElement>('[slot="empty"]')!.getBoundingClientRect().height).toBe(0);
  });
});
