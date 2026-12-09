import { describe, it, expect } from 'vitest';
import { groupView, RowGeometry } from './row-groups.js';

describe('groupView', () => {
  const keys = ['late', 'soon', 'late', 'later', 'soon', 'late'];
  const keyOf = (i: number) => keys[i];

  it('keeps groups in the order the source names them and rows in the order given', () => {
    const v = groupView([0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5], keyOf);
    expect(v.order).toEqual([0, 2, 5, 1, 4, 3]);
    expect(v.groups).toEqual([
      { key: 'late', start: 0, count: 3 },
      { key: 'soon', start: 3, count: 2 },
      { key: 'later', start: 5, count: 1 },
    ]);
  });

  it('a sort moves rows inside their group, not the groups', () => {
    const v = groupView([5, 4, 3, 2, 1, 0], [0, 1, 2, 3, 4, 5], keyOf);
    expect(v.order).toEqual([5, 2, 0, 4, 1, 3]);
    expect(v.groups.map((g) => g.key)).toEqual(['late', 'soon', 'later']);
  });

  it('a group a filter emptied leaves no header', () => {
    const v = groupView([0, 2, 3], [0, 2, 3], keyOf);
    expect(v.groups).toEqual([{ key: 'late', start: 0, count: 2 }, { key: 'later', start: 2, count: 1 }]);
  });

  it('no rows, no groups', () => {
    expect(groupView([], [], keyOf)).toEqual({ order: [], groups: [] });
  });
});

describe('RowGeometry', () => {
  it('without groups is index × row height', () => {
    const g = new RowGeometry(100, 30);
    expect(g.top(0)).toBe(0);
    expect(g.top(7)).toBe(210);
    expect(g.total).toBe(3000);
    expect(g.indexAt(0)).toBe(0);
    expect(g.indexAt(29)).toBe(0);
    expect(g.indexAt(30)).toBe(1);
    expect(g.groupAt(500)).toBe(-1);
  });

  it('each group adds one header line above its first row', () => {
    // groups start at rows 0, 3, 5 — rows 30 tall, headers 20 tall
    const g = new RowGeometry(6, 30, [0, 3, 5], 20);
    expect([0, 1, 2, 3, 4, 5].map((i) => g.top(i))).toEqual([20, 50, 80, 130, 160, 210]);
    expect([0, 1, 2].map((i) => g.headerTop(i))).toEqual([0, 110, 190]);
    expect(g.total).toBe(240);
  });

  it('a position answers the row under it; on a header, that group\'s first row', () => {
    const g = new RowGeometry(6, 30, [0, 3, 5], 20);
    expect(g.indexAt(0)).toBe(0);     // first header
    expect(g.indexAt(19)).toBe(0);
    expect(g.indexAt(20)).toBe(0);
    expect(g.indexAt(50)).toBe(1);
    expect(g.indexAt(109)).toBe(2);
    expect(g.indexAt(110)).toBe(3);   // second header
    expect(g.indexAt(130)).toBe(3);
    expect(g.indexAt(160)).toBe(4);
    expect(g.indexAt(195)).toBe(5);   // third header
    expect(g.groupAt(0)).toBe(0);
    expect(g.groupAt(109)).toBe(0);
    expect(g.groupAt(110)).toBe(1);
    expect(g.groupAt(239)).toBe(2);
  });

  it('top and indexAt agree for every row', () => {
    const starts = [0, 1, 4, 40, 41, 90];
    const g = new RowGeometry(100, 36, starts, 28);
    for (let i = 0; i < 100; i++) {
      expect(g.indexAt(g.top(i))).toBe(i);
      expect(g.indexAt(g.top(i) + 35)).toBe(i);
    }
  });

  it('counts body positions from the first row after a frozen band', () => {
    const g = new RowGeometry(10, 30, [], 0, 2);
    expect(g.top(2)).toBe(0);
    expect(g.top(5)).toBe(90);
    expect(g.total).toBe(240);
    expect(g.indexAt(95)).toBe(5);
  });
});
