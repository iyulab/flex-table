import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/index.js';
import type { FlexTable } from '../../src/flex-table.js';
import type { RowGrouping } from '../../src/index.js';

/**
 * Rows drawn in groups: a header line above each group's rows, the current group's header kept under the column
 * header while its rows scroll, and the window still drawing only what is in view. Measured on computed boxes and
 * hit-tests — the layout is what the contract is about.
 */

let table: FlexTable;
const ROW_H = 32;
const HEAD_H = 24;
const BUCKETS = ['late', 'soon', 'later'];

interface Order { id: number; due: string; amount: number }

function orders(n: number): Order[] {
  // late: first tenth · soon: next three tenths · later: the rest — handed over interleaved, so grouping has work to do
  return Array.from({ length: n }, (_, i) => ({ id: i + 1, due: BUCKETS[i % 10 === 0 ? 0 : i % 10 < 4 ? 1 : 2], amount: (i % 7) * 100 }));
}

function mount(n: number, by: RowGrouping<Order> | null = { key: 'due', height: HEAD_H, summary: (g) => `sum ${g.rows.reduce((a, r) => a + r.amount, 0)}` }): FlexTable {
  const el = document.createElement('flex-table') as FlexTable;
  el.style.display = 'block';
  el.style.width = '400px';
  el.style.height = '400px';
  el.rowHeight = ROW_H;
  document.body.appendChild(el);
  el.columns = [{ key: 'id', label: 'ID', type: 'number', width: 120 }, { key: 'amount', label: 'Amount', type: 'number', width: 120 }];
  el.data = orders(n) as never;
  el.groupBy = by as never;
  return el;
}

async function settle(el: FlexTable): Promise<void> {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 120));
  await el.updateComplete;
}

const $$ = <T extends HTMLElement>(sel: string) => [...table.shadowRoot!.querySelectorAll<T>(sel)];
const headers = () => $$('.ft-group-header');
const rowIds = () => $$('.ft-body .ft-row').sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map((r) => Number(r.querySelector('.ft-cell')!.textContent!.trim().replace(/,/g, '')));
const bandBottom = () => table.shadowRoot!.querySelector('.ft-header')!.getBoundingClientRect().bottom;

beforeEach(async () => { window.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 100)); });
afterEach(() => table?.remove());

describe('rows in groups', () => {
  it('draws each group under its header, groups in the order the data names them', async () => {
    table = mount(30);
    await settle(table);
    const hs = headers();
    expect(hs.map((h) => h.dataset.group).slice(0, 2)).toEqual(['late', 'soon']);
    expect(hs[0].querySelector('.ft-group-count')!.textContent).toBe('3');
    expect(hs[0].querySelector('.ft-group-summary')!.textContent).toBe('sum 900');
    // late = ids 1, 11, 21 — then soon starts with 2, 3, 4
    expect(rowIds().slice(0, 6)).toEqual([1, 11, 21, 2, 3, 4]);
    // the first header sits right under the column header, its first row right under it, nothing overlaps
    const h0 = hs[0].getBoundingClientRect();
    const first = $$('.ft-body .ft-row[data-row="0"]')[0].getBoundingClientRect();
    expect(Math.round(h0.top)).toBe(Math.round(bandBottom()));
    expect(Math.round(h0.height)).toBe(HEAD_H);
    expect(Math.round(first.top)).toBe(Math.round(h0.bottom));
    const h1 = hs[1].getBoundingClientRect();
    const lastOfFirst = $$('.ft-body .ft-row[data-row="2"]')[0].getBoundingClientRect();
    expect(Math.round(h1.top)).toBe(Math.round(lastOfFirst.bottom));
  });

  it('without groupBy nothing changes: no header lines, rows at index × row height', async () => {
    table = mount(30, null);
    await settle(table);
    expect(headers()).toHaveLength(0);
    expect(rowIds().slice(0, 4)).toEqual([1, 2, 3, 4]);
    const r3 = $$('.ft-body .ft-row[data-row="3"]')[0].getBoundingClientRect();
    expect(Math.round(r3.top - bandBottom())).toBe(3 * ROW_H);
  });

  it('keeps the current group\'s header under the column header while its rows scroll, and the next header pushes it out', async () => {
    table = mount(300);   // late 30 · soon 90 · later 180
    await settle(table);
    table.scrollTop = HEAD_H + 10 * ROW_H;   // deep inside «late»
    await settle(table);
    const late = headers().find((h) => h.dataset.group === 'late')!;
    expect(Math.round(late.getBoundingClientRect().top)).toBe(Math.round(bandBottom()));
    // it is what the pointer meets there, not the row scrolled beneath it
    const box = late.getBoundingClientRect();
    const hit = table.shadowRoot!.elementFromPoint(box.left + 20, box.top + HEAD_H / 2)!;
    expect(hit.closest('.ft-group-header')).toBe(late);

    // «soon» begins after 30 rows: scroll until its header is half over the stuck one
    const soonTop = HEAD_H + 30 * ROW_H;
    table.scrollTop = soonTop - HEAD_H / 2;
    await settle(table);
    const lateNow = headers().find((h) => h.dataset.group === 'late')!.getBoundingClientRect();
    const soonNow = headers().find((h) => h.dataset.group === 'soon')!.getBoundingClientRect();
    expect(Math.round(lateNow.bottom)).toBe(Math.round(soonNow.top));
    expect(lateNow.top).toBeLessThan(bandBottom());

    table.scrollTop = soonTop + 5 * ROW_H;
    await settle(table);
    const soon = headers().find((h) => h.dataset.group === 'soon')!;
    expect(Math.round(soon.getBoundingClientRect().top)).toBe(Math.round(bandBottom()));
  });

  it('draws only the rows in view of 5,000, wherever it is scrolled, and every row in view is there', async () => {
    table = mount(5000);
    await settle(table);
    for (const at of [0, 20_000, 80_000, 150_000]) {
      table.scrollTop = at;
      await settle(table);
      const rows = $$('.ft-body .ft-row');
      expect(rows.length, `rows in the DOM at scrollTop ${at}`).toBeLessThan(40);
      expect(headers().length).toBeLessThanOrEqual(3);
      // no gap: from under the stuck header to the bottom edge every ROW_H band holds a row or a header
      const host = table.getBoundingClientRect();
      const boxes = [...rows, ...headers()].map((e) => e.getBoundingClientRect());
      for (let y = bandBottom() + HEAD_H + 2; y < host.bottom - 20; y += ROW_H / 2) {
        expect(boxes.some((b) => b.top <= y && b.bottom > y), `nothing drawn at y=${Math.round(y)} (scrollTop ${at})`).toBe(true);
      }
    }
    // the scroll height holds every row and every header
    const body = table.shadowRoot!.querySelector<HTMLElement>('.ft-body')!;
    expect(Math.round(body.getBoundingClientRect().height)).toBe(5000 * ROW_H + 3 * HEAD_H);
  });

  it('with hundreds of groups the window still lands on the rows in view', async () => {
    // 500 groups of ten: far down, the header lines above add up to many rows' worth of height
    table = mount(5000, { key: (r) => String(Math.floor((r.id - 1) / 10)).padStart(3, '0'), height: HEAD_H });
    await settle(table);
    for (const at of [60_000, 150_000]) {
      table.scrollTop = at;
      await settle(table);
      const rows = $$('.ft-body .ft-row');
      expect(rows.length).toBeLessThan(40);
      const host = table.getBoundingClientRect();
      const boxes = [...rows, ...headers()].map((e) => e.getBoundingClientRect());
      for (let y = bandBottom() + HEAD_H + 2; y < host.bottom - 20; y += ROW_H / 2) {
        expect(boxes.some((b) => b.top <= y && b.bottom > y), `nothing drawn at y=${Math.round(y)} (scrollTop ${at})`).toBe(true);
      }
    }
  });

  it('sorting orders rows inside each group and leaves the groups where they are', async () => {
    table = mount(30);
    await settle(table);
    table.sortCriteria = [{ key: 'id', direction: 'desc' }];
    await settle(table);
    expect(headers().map((h) => h.dataset.group).slice(0, 2)).toEqual(['late', 'soon']);
    expect(rowIds().slice(0, 5)).toEqual([21, 11, 1, 24, 23]);
  });

  it('a filter that empties a group removes its header', async () => {
    table = mount(30);
    await settle(table);
    table.setFilter('id', (v) => Number(v) % 10 !== 1);   // drops every «late» row
    await settle(table);
    expect(headers().map((h) => h.dataset.group)).toEqual(['soon', 'later']);
  });

  it('the arrow keys walk rows across a group header, and the row arrived at is not hidden under the stuck header', async () => {
    table = mount(300);
    await settle(table);
    await userEvent.click($$('.ft-body .ft-row[data-row="0"] .ft-cell')[0]);
    for (let i = 0; i < 40; i++) await userEvent.keyboard('{ArrowDown}');
    await settle(table);
    expect(table.activeCell?.row).toBe(40);
    const row = $$('.ft-body .ft-row[data-row="40"]')[0].getBoundingClientRect();
    expect(row.bottom).toBeLessThanOrEqual(table.getBoundingClientRect().bottom + 1);
    for (let i = 0; i < 25; i++) await userEvent.keyboard('{ArrowUp}');
    await settle(table);
    expect(table.activeCell?.row).toBe(15);
    const up = $$('.ft-body .ft-row[data-row="15"]')[0].getBoundingClientRect();
    const stuck = headers().map((h) => h.getBoundingClientRect()).find((b) => Math.round(b.top) === Math.round(bandBottom()))!;
    expect(up.top).toBeGreaterThanOrEqual(stuck.bottom - 1);
  });

  it('says its place in the grid: header lines are rows, and the row count holds them', async () => {
    table = mount(30);
    await settle(table);
    expect(table.getAttribute('aria-rowcount')).toBe(String(1 + 30 + 3));
    const hs = headers();
    expect(hs[0].getAttribute('role')).toBe('row');
    expect(hs[0].getAttribute('aria-rowindex')).toBe('2');
    expect(hs[0].querySelector('[role="rowheader"]')!.getAttribute('aria-colspan')).toBe('2');
    expect($$('.ft-body .ft-row[data-row="0"]')[0].getAttribute('aria-rowindex')).toBe('3');
    expect(hs[1].getAttribute('aria-rowindex')).toBe('6');           // header · 3 rows · header
    expect($$('.ft-body .ft-row[data-row="3"]')[0].getAttribute('aria-rowindex')).toBe('7');
  });
});
