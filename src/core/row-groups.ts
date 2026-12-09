/** The result of grouping a view: the row order to draw, and where each group begins. */
export interface GroupedView {
  /** Data indices in drawing order — the groups one after another. */
  order: number[];
  /** Each group's key, first visual index and row count, in drawing order. */
  groups: Array<{ key: string; start: number; count: number }>;
}

/**
 * Partitions a view into groups without reordering rows inside a group.
 *
 * Groups stand in the order the source names them (`sourceOrder` — the filtered rows in data order), so a sort
 * moves rows inside their group and never shuffles the groups themselves.
 */
export function groupView(
  sorted: readonly number[],
  sourceOrder: readonly number[],
  keyOf: (dataIndex: number) => string,
): GroupedView {
  const buckets = new Map<string, number[]>();
  for (const i of sourceOrder) {
    const k = keyOf(i);
    if (!buckets.has(k)) buckets.set(k, []);
  }
  for (const i of sorted) {
    const k = keyOf(i);
    let b = buckets.get(k);
    if (!b) buckets.set(k, (b = []));
    b.push(i);
  }
  const order: number[] = [];
  const groups: GroupedView['groups'] = [];
  for (const [key, b] of buckets) {
    if (b.length === 0) continue;
    groups.push({ key, start: order.length, count: b.length });
    for (const i of b) order.push(i);
  }
  return { order, groups };
}

/**
 * Where rows sit vertically when group headers stand between them. Rows keep one fixed height; each group adds one
 * header line above its first row. With no groups this is plain `index * rowHeight`.
 *
 * `offset` is the number of leading rows drawn elsewhere (a frozen band): body positions count from the first row
 * after it.
 */
export class RowGeometry {
  constructor(
    private readonly rowCount: number,
    private readonly rowHeight: number,
    private readonly starts: readonly number[] = [],
    private readonly headerHeight: number = 0,
    private readonly offset: number = 0,
  ) {}

  /** How many groups begin at or before row `index` — its own group included. */
  groupsThrough(index: number): number {
    let lo = 0, hi = this.starts.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.starts[mid] <= index) lo = mid + 1; else hi = mid;
    }
    return lo;
  }

  /** Top edge of row `index`, from the top of the body. */
  top(index: number): number {
    return (index - this.offset) * this.rowHeight + this.groupsThrough(index) * this.headerHeight;
  }

  /** Top edge of group `g`'s header, from the top of the body. */
  headerTop(g: number): number {
    return (this.starts[g] - this.offset) * this.rowHeight + g * this.headerHeight;
  }

  /** Height of everything: rows and headers. */
  get total(): number {
    return Math.max(0, this.rowCount - this.offset) * this.rowHeight + this.starts.length * this.headerHeight;
  }

  /** The group whose header or rows hold body position `y` (the last one that begins at or above it); -1 with no groups. */
  groupAt(y: number): number {
    let lo = 0, hi = this.starts.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.headerTop(mid) <= y) lo = mid + 1; else hi = mid;
    }
    return lo - 1;
  }

  /** The row at body position `y`. A position on a group's header answers that group's first row. Not clamped to the row count. */
  indexAt(y: number): number {
    if (this.starts.length === 0 || this.headerHeight === 0) return this.offset + Math.floor(y / this.rowHeight);
    const g = Math.max(0, this.groupAt(y));
    const into = y - this.headerTop(g) - this.headerHeight;
    return this.starts[g] + Math.max(0, Math.floor(into / this.rowHeight));
  }
}
