# flex-table

A lightweight, schema-agnostic data grid web component built with [Lit](https://lit.dev/).

Designed for effortless data input and crystal-clear visibility. Bridges the gap between spreadsheet freedom and database structural integrity.

**`flex-table` vs. `URichTable`** (`@iyulab/data-components`): both can consume external data
sources such as OData — the choice is about scale and interaction, not the data source.

- **`flex-table`** — large datasets, cell-level editing, spreadsheet-grade interaction
- **`URichTable`** — small-to-medium datasets, row-level CRUD, selection/filter-focused UX

## Install

```bash
npm install @iyulab/flex-table
```

## Quick Start

```html
<!-- The table scrolls inside itself, so give it a height — see Sizing below. -->
<flex-table style="height: 400px" row-height="32" show-row-numbers></flex-table>

<script type="module">
  import '@iyulab/flex-table';

  const table = document.querySelector('flex-table'); // the tag gives the element its type

  table.columns = [
    { key: 'name', label: 'Name', type: 'text', width: 200 },
    { key: 'age', label: 'Age', type: 'number', width: 100 },
    { key: 'active', label: 'Active', type: 'boolean', width: 80 },
  ];

  table.data = [
    { name: 'Alice', age: 30, active: true },
    { name: 'Bob', age: 25, active: false },
  ];
</script>
```

## Features

- **Virtual Scroll** — Smooth scrolling through 100,000+ rows (horizontal + vertical)
- **Keyboard Navigation** — Arrow, Tab, Home, End, Ctrl+Home/End
- **Inline Editing** — Enter/F2 to edit, Escape to cancel, type-aware editors
- **Custom Editor** — `editor` callback for fully custom cell editing UI
- **Validation** — `validator` callback with visual feedback (red border + `aria-invalid`)
- **Range Selection** — Shift+Arrow, Shift+Click for multi-cell selection
- **Column Selection** — Ctrl+Click header or `selectColumn()` API
- **Row Selection** — Checkbox-based row selection (`selectable`, single/multi mode)
- **Clipboard** — Ctrl+C/X/V with TSV format (Excel/Google Sheets compatible, RFC 4180), through the browser's own copy/cut/paste where it fires and the Clipboard API where it does not (Safari)
- **Sorting** — Click header to sort (asc/desc/none), Shift+click for multi-sort
- **Column Menu** — A 24×24 button in every header opens the column's menu: sort, filter, hide/show, auto-fit, wider/narrower (also opens on header right-click)
- **Column Resize** — Drag header border, double-click to auto-fit, Alt+Arrow keyboard resize, or the column menu
- **Column Widths** — A column without `width` sizes to its content (measured once, when its rows are first drawn, up to 320px; a web font that arrives later widens it if the text needs more); `grow` columns share the width the others leave empty, so a wide screen is used and a narrow one scrolls
- **Column Operations** — `addColumn()`, `deleteColumn()`, `moveColumn()` with undo
- **Pinned Columns** — Freeze columns to left or right (`pinned: 'left' | 'right'`)
- **Filtering** — Programmatic API + built-in header filter UI (`show-filters`)
- **Filter Types** — Text search, number range, boolean toggle, date/datetime range picker
- **Row Operations** — `addRow()`, `deleteRows()`, `updateRows()` with undo
- **Undo/Redo** — Ctrl+Z / Ctrl+Y for all operations; configurable stack size
- **Export** — CSV, TSV, JSON, XLSX; full data or selection-only
- **Dark Theme** — Auto via `prefers-color-scheme`, or manual `theme="dark"`
- **Row Numbers** — Optional `show-row-numbers` attribute with sticky positioning
- **Footer Row** — Summary/aggregate row via `footer-data` property
- **Data Mode** — Client-side or server-side sorting/filtering (`dataMode`)
- **Context Menu** — `context-menu` event for custom right-click menus; Shift+F10 or the context-menu key opens it on the active cell
- **React Wrapper** — `@iyulab/flex-table/react` subpath for idiomatic React usage
- **ARIA** — `role="grid"` with roving focus (the focus sits on the active cell or header cell, so screen readers announce each move), `aria-sort`, `aria-selected`, `aria-readonly`, `aria-invalid`, `aria-rowcount`, `aria-colcount`, `aria-rowindex`, `aria-colindex`

## Sizing

The table scrolls inside itself and measures the viewport from the host's own height. **Give it a
height** — directly, or through a constrained parent:

```css
flex-table { height: 400px; }
```

```css
/* or let a flex parent constrain it */
.page      { height: 100%; display: flex; flex-direction: column; }
.page flex-table { flex: 1 1 auto; min-height: 0; }
```

The outline, surface and scrollbars are drawn by the `base` part inside the shadow root, so a page-wide
reset (`* { border: 0 }`, as Tailwind's preflight does) cannot strip them; style the box with
`flex-table::part(base)`. `scrollTop`, `scrollLeft`, `scrollTo` and the `scroll` event work on the host.

⚠ **Without a height constraint the virtual scroll has nothing to virtualise against.** The body
carries the full content height, so an unconstrained host grows to match it and the viewport
measurement ends up equal to the content — every row is rendered. Measured with 1,000 rows and no
height: the element becomes ~32,000px tall and all 1,000 rows are in the DOM. The same data in a
300px-tall host renders only the visible window (well under a fifth of the rows). That is the
difference between the "100,000+ rows" claim in Features and a page that stalls.

Small fixed data sets are fine unconstrained — the point is that the virtual-scroll guarantee is a
guarantee about a *constrained* host. `height-model.browser.test.ts` pins both sides of this.

## Right-to-left

Under `dir="rtl"` the grid mirrors: columns run from the right, a start-side pinned column stays at the right edge, and the keys
follow the screen (the left arrow goes to the next column, Alt+left widens the column; dragging a resize handle toward the end edge
widens it). Left-to-right rendering is unchanged. `scrollLeft` on the element follows the browser convention (zero at the start
edge, negative toward the end in a right-to-left page).

## Properties

| Property | Attribute | Type | Default | Description |
|----------|-----------|------|---------|-------------|
| `columns` | — | `ColumnDefinition[]` | `[]` | Column definitions |
| `data` | — | `DataRow[]` | `[]` | Data rows (`Record<string, unknown>[]`) |
| `rowHeight` | `row-height` | `number` | `32` | Row height in pixels. Falls back to the `--ft-row-height` token when not set — see [Density](#density-and-header-hierarchy) |
| `headerHeight` | `header-height` | `number` | row height + 8 | Height of the header row in pixels. Set it where the rows are tall and the header should not be |
| `showRowNumbers` | `show-row-numbers` | `boolean` | `false` | Show row number column |
| `theme` | `theme` | `'light' \| 'dark'` | auto | Force theme; auto-detects `prefers-color-scheme` |
| `editable` | `editable` | `boolean` | `true` | Global read-only mode when `false` — the built-in cell menu then has no «Insert row» or «Delete row». Defaults to `true` — a purely read-only grid should set this explicitly rather than relying on per-column `editable: false` alone, since it's also what makes Enter fire `row-activate` (see [Events](#events)) instead of entering edit mode |
| `clickToEdit` | `click-to-edit` | `boolean` | `false` | One plain click on a cell that takes edits opens its editor (a boolean cell flips), instead of a double click. That click does not send `row-activate`; Shift/Ctrl/⌘ clicks still select and a drag still marks a range |
| `enterMove` | `enter-move` | `'down' \| 'next' \| 'none'` | `'down'` | Where the selection goes after **Enter** commits a cell edit: the cell below (default), the next cell in reading order as Tab goes (onto the next row at the end of a row; the left side in a right-to-left page), or nowhere — the Excel setting "After pressing Enter, move selection". The last cell stays selected |
| `showFilters` | `show-filters` | `boolean` | `false` | Offer the built-in filter dropdowns through each column menu («Filter…») |
| `layout` | `layout` | `'auto' \| 'table' \| 'cards'` | `'auto'` | Rows as a grid or as cards — `auto` draws cards on a phone-width screen or where the columns do not fit a narrower place (see *Narrow screens*) |
| `cardBreakpoint` | `card-breakpoint` | `number` | `600` | The width (px) below which `auto` considers cards |
| `renderCard` | — | `(row, index) => unknown` | — | Draws one row's card yourself |
| `maxRows` | `max-rows` | `number` | `0` | Max row count (0 = unlimited); blocks `addRow()` and paste expansion |
| `maxUndoSize` | `max-undo-size` | `number` | `100` | Max undo history stack size |
| `selectable` | `selectable` | `boolean \| (row) => boolean` | `false` | Enable row-level checkbox selection. A function of the row decides per row (the shape a column's `editable` takes): a rejected row draws a disabled checkbox and is left out of select-all, Shift-range and Shift+Space. `setSelection()` / `selectWhere()` are not filtered |
| `rowKey` | `row-key` | `string \| (row) => unknown` | `'_id'` | What names a row — selection is kept by this id (see [Row Selection](#row-selection)) |
| `selectionMode` | `selection-mode` | `'single' \| 'multi'` | `'multi'` | Row selection mode |
| `dataMode` | `data-mode` | `'client' \| 'server'` | `'client'` | Client-side or server-side data processing |
| `groupBy` | — | `RowGrouping \| null` | `null` | Draws the rows in groups under header lines — see [Rows in Groups](#rows-in-groups) |
| `cursor` | `cursor` | `'cell' \| 'row'` | `'cell'` | What the keyboard and the pointer stand on — one cell, or the whole row (see [A list with a row cursor](#a-list-with-a-row-cursor)) |
| `footerData` | `footer-data` | `Record<string, string \| number \| TemplateResult> \| null` | `null` | Footer/summary row data (keys match column keys). A string or template shows as given; a number is written with the column's `format`. An entry wins over the column's `aggregate` (see [Footer totals](#footer-totals)) |
| `emptyMessage` | `empty-message` | `string` | `''` | Shown when `data` is empty and not `loading` (while loading: locale `loadingData`, 'Loading…'). Empty uses the locale string `noData` ('No data') |
| `noMatchingMessage` | `no-matching-message` | `string` | `''` | Shown when `data` has rows but every one is hidden by an active column filter. Empty uses the locale string `noMatchingData` |
| `loadingMessage` | `loading-message` | `string` | `''` | Shown while `loading` with no rows on screen. Empty uses the locale string `loadingData` ('Loading…') |
| `error` | — | `{ message: string } \| null` | `null` | The last load failure. While set, `error.message` is shown as an alert where the rows or the empty state would be, so a failed query does not look like "no data". Pass a data source's `error` as is |
| `stylesheets` | — | `CSSStyleSheet[]` | `[]` | Constructable stylesheets adopted into the shadow root alongside the grid's own styles — the escape hatch for styling content a `render` function inserts, since document CSS doesn't cross the shadow boundary. Reassigning swaps the previous set, it doesn't accumulate |

### Read-only Properties

| Property | Type | Description |
|----------|------|-------------|
| `visibleColumns` | `ColumnDefinition[]` | Columns where `hidden !== true` |
| `filteredRowCount` | `number` | Number of rows after filtering |
| `canUndo` | `boolean` | Whether undo is available |
| `canRedo` | `boolean` | Whether redo is available |
| `activeCell` | `CellPosition \| null` | Currently focused cell `{ row, col }` |
| `editingCell` | `CellPosition \| null` | Currently editing cell `{ row, col }` |
| `sortCriteria` | `SortCriteria[]` | Active sort criteria `[{ key, direction }]`. Also settable: shows that sort on the headers and re-sorts in client mode, without firing `sort-change` — give it a data source's `sortCriteria` (the initial or restored sort of a server-paged list) |
| `filterKeys` | `string[]` | Column keys with active filters |
| `filters` | `FilterModels` | The filters as plain models by column key (`{ name: { type: 'text', mode: 'contains', value: 'ali' } }`) — save them, send them to a server, set them back. Also settable (quiet: no `filter-change`; filters set with a bare predicate stay). A filter set with a bare predicate has no model and is not listed |

## Column Definition

```typescript
interface ColumnDefinition {
  key: string;             // The row property, or a dot path into a nested record ('Customer.Name' — see below)
  label: string;           // Column header text
  type?: ColumnType;       // 'text' | 'number' | 'boolean' | 'date' | 'datetime' | 'select' (any other string falls back to 'text')
  width?: number;          // Column width in pixels (default: the header and first rendered rows' content, up to 320)
  grow?: number;           // Share of the table's spare width (like flex-grow) — the table fills its width
  minWidth?: number;       // Minimum width in pixels (default: 40, enforced in rendering)
  hidden?: boolean;        // Hide column from view
  sortable?: boolean;      // Enable sorting (default: true)
  compare?: (a, b) => number; // How two rows order when sorting by this column, ascending — for an order the values alone do not give
  filterable?: boolean;    // Offer Filter in its menus (default: true)
  card?: 'title' | 'hidden' | 'always'; // Its place in a card on narrow screens (default: first column is the title; an empty value's line is left out unless `render` or `always`)
  align?: 'start' | 'center' | 'end';       // Cell alignment (default from type: number → end, boolean → center, else start)
  headerAlign?: 'start' | 'center' | 'end'; // Header alignment (default: the cell alignment above)
  description?: string;      // What the values mean — an info icon beside the label opens it as a tooltip
  editable?: boolean | ((row, col) => boolean); // Per-column edit control, or per row (follows global editable) — see below
  pinned?: 'left' | 'right'; // Freeze column during horizontal scroll
  options?: string[] | SelectOption[]; // Allowed values for type: 'select' (SelectOption = { label, value })
  autocomplete?: boolean | 'strict'; // Suggest existing column values while editing; 'strict' rejects values not in the list
  format?: string | ((value, row, col) => string); // Display format, see "format vs render" below
  exportValue?: (value, row) => string | number | boolean | Date | null; // What export writes for this column (default: the raw value)
  aggregate?: 'sum' | 'avg' | 'count' | 'min' | 'max' | ((values, rows) => unknown); // Footer summary of the shown rows (see "Footer totals")
  render?: CellRenderer;   // Custom cell render: (value, row, col) => TemplateResult | string
  editor?: CellEditor;     // Custom cell editor: (value, row, col) => TemplateResult
  validator?: CellValidator; // Validate before commit: (value, row, col) => string | null
  conditionalRules?: ConditionalRule[]; // Per-cell style rules, see below
  mergeRepeated?: boolean | ((row, previousRow, col) => boolean); // Merge runs of repeated values, see below
  reveal?: 'always' | 'hover';   // 'hover': show only while the row is hovered, focused or selected (row actions)
}
```

The `editor` callback must return a Lit `TemplateResult` containing an input element with class `"ft-editor"`. The component reads `.value` from that element on commit. See [Custom Editor](#custom-editor) for details.

The `validator` callback returns `null` if valid, or an error message string. On failure, the cell shows a red border for 3 seconds and a `validation-error` event is dispatched.

A `number` column's built-in editor reads numbers the way people type them in the active `Locale` — `1,5` on a comma-decimal page is 1.5, `1.234,5` is 1234.5 — and shows the value with that locale's decimal separator. Text that is not a number is rejected the same way as a validator failure (`error` is the localized "Enter a number"). The number filter's conditions and pasted values are read the same way; pasted text that is not a number stays text.

A `date` column's built-in editor is `u-date-picker` from `@iyulab/components`: a text box that shows and takes `YYYY-MM-DD` in every browser language (the native date input would show the browser's UI language, e.g. `10/02/2026`), with a calendar beside it — click the box or press ArrowDown, and a picked day is the new value. It also reads `2026/10/2`, `20261002` and `10-02` (this year), stores the ISO date string, and rejects text that is not a date (`error` is the localized "Enter a date as YYYY-MM-DD"). Pasted dates are read the same way. A `datetime` column's editor works the same with a time: it shows `YYYY-MM-DD HH:mm` in local time, reads `2026-10-02 14:05` (a date alone is midnight), and stores the local `YYYY-MM-DDTHH:mm` string; in its calendar a day and a time are applied together with Apply. While the calendar is open, Escape closes the calendar; the next Escape cancels the edit.

### Nested values — dot-path keys

A `key` may be a path into a nested record: `{ key: 'Customer.Name', label: 'Customer' }` reads `row.Customer.Name` —
what a server list gets from OData `$expand` (the source's `expand` option). Display, `format`, sorting, filtering,
copying, editing, import and export all read and write the cell through the same path, and the server sort of that
column is `$orderby=Customer/Name`. A row that has a property named by the whole key (`'@odata.etag'`) gives that
property; the path is read only when the name is not there. `getCellValue(row, key)` / `setCellValue(row, key, value)`
(root entry) are the functions the table uses.

```typescript
const source = createODataSource('/api/orders', { expand: 'Customer($select=Name)' });
const columns: ColumnDefinition[] = [
  { key: 'Number', label: 'Order' },
  { key: 'Customer.Name', label: 'Customer' }, // sortable on the server, exported as shown
];
```

### Footer totals

A column's `aggregate` summarizes **the rows the table shows** — after the filters — in a footer row, written with the
column's `format` (`count` is a plain number). It recomputes when a filter, the data or an edit changes what is shown:

```typescript
const columns: ColumnDefinition<Line>[] = [
  { key: 'account', label: 'Account', aggregate: 'count' },                                      // "12"
  { key: 'amount', label: 'Amount', type: 'number', format: '#,##0;(#,##0)', aggregate: 'sum' }, // "(1,234)"
  { key: 'qty', label: 'Qty', type: 'number', aggregate: (values) => values.filter((v) => Number(v) > 0).length },
];
```

`'sum'` · `'avg'` · `'min'` · `'max'` read numbers (a numeric string counts; empty cells do not); `'count'` counts
non-empty cells; a function gets the column's values and the rows. A `footerData` entry for the column wins — use it for
a label (`{ account: 'Total' }`) or a value the table cannot compute. **A server-paged table holds one page**, so it
computes no aggregates — give the totals the server computed as `footerData` numbers (`{ amount: 1234567 }`), which are
written with the column's `format` like the cells. `getFilteredRows()` returns the rows the
aggregates read.

### `format` vs `render`

Both control how a cell's raw value is displayed, but they differ in what they replace:

- **`format`**: a plain string pattern (Excel-style, e.g. `'#,##0.00'`, `'0.00%'`, `'$#,##0'`, `'yyyy-MM-dd'`) or a `(value, row, col) => string` function. Only the *displayed text* changes — editing, sorting, filtering, and export all keep operating on the raw underlying value (give the column an `exportValue` when the file should carry what the list shows, see Export). Use this for number/date/currency display formatting.
- **`render`**: a `(value, row, col) => TemplateResult | string` function that replaces the cell's rendered content entirely — badges, links, icons, multi-field composites. Sorting/filtering still use the raw value, but the visual output is fully custom.

```typescript
const columns: ColumnDefinition<Order>[] = [
  { key: 'total', label: 'Total', format: '#,##0.00' },                 // "1,234.50"
  { key: 'placedAt', label: 'Placed', format: 'yyyy-MM-dd' },           // date pattern
  { key: 'status', label: 'Status', render: (v) => html`<span class="badge badge-${v}">${v}</span>` },
];
```

If both are set on the same column, `render` takes precedence — `format` has no effect once a custom `render` fully controls the cell's output.

A number pattern is read the way a spreadsheet reads it, so a format copied from Excel shows the same text:

| Pattern | `-1234` | `0` | `1234` |
|---|---|---|---|
| `'#,##0'` | `-1,234` | `0` | `1,234` |
| `'₩#,##0'` | `-₩1,234` | `₩0` | `₩1,234` |
| `'#,##0;(#,##0);"-"'` | `(1,234)` | `-` | `1,234` |
| `'#,##0;[Red](#,##0)'` | `(1,234)` in the theme's danger color | `0` | `1,234` |
| `'#,##0원'` | `-1,234원` | `0원` | `1,234원` |
| `'#,##0,"K"'` | `-1K` | `0K` | `1K` |

Supported: up to four `;` sections (positive; negative; zero; text — the negative section shows the absolute value, so
write its sign or parentheses), digit placeholders `0` `#` `?`, grouping `,`, trailing `,` (÷1000 each), `%`, quoted
`"…"` and `\` literals (any other character is a literal too), `_x` alignment space, `[$₩-412]` symbols, `@` in the text
section, and the colors `[Red]` `[Green]` `[Blue]` `[Yellow]` `[Black]`, painted with the theme's danger, success, info
and warning colors. Separators follow the app locale. Conditions (`[>100]`), `[Color N]`, scientific and fractions are
not supported: the value shows unformatted and the table warns once.

### Conditional Formatting

`conditionalRules` applies a style to a cell when its `when` predicate matches — a declarative alternative to writing a `render` function just to color-code status/threshold values:

```typescript
const columns: ColumnDefinition<Order>[] = [
  {
    key: 'status',
    label: 'Status',
    conditionalRules: [
      { when: (v) => v === 'overdue', style: { color: '#dc2626', fontWeight: 'bold' } },
      { when: (v) => v === 'paid', style: { color: '#16a34a' } },
    ],
  },
];
```

Rules are evaluated in order and combined; later matching rules override earlier ones for overlapping style properties.

### Row actions that appear on hover

A column of row actions (edit, a "more" menu) repeated on every row turns a list into a wall of
buttons. `reveal: 'hover'` shows that column's content only while its row is hovered, holds focus or
is selected. The controls stay in the DOM and focusable — Tab reveals them — touch screens (no
hover) always show them, and they are not printed.

```ts
{ key: 'actions', label: '', width: 72, editable: false, reveal: 'hover',
  render: (_, row) => html`<u-button size="sm" appearance="plain" aria-label="Edit">…</u-button>` }
```

### Merging Repeated Values

A list of child rows under a parent — order lines under an order, boxes under a shipment — repeats the parent's columns on every line. `mergeRepeated` draws each run of repeated values as one merged cell: the value shows once, on the run's first row, and the lines between the run's rows are dropped.

```typescript
const columns: ColumnDefinition<OrderLine>[] = [
  { key: 'orderNo', label: 'Order', mergeRepeated: true },
  // Two adjacent orders can share a customer — merge only within one order.
  { key: 'customer', label: 'Customer', mergeRepeated: (row, prev) => row.orderNo === prev.orderNo },
  { key: 'product', label: 'Product' },
  { key: 'qty', label: 'Qty', type: 'number' },
];
```

Every row keeps its own value. Sorting, filtering, copying, CSV/XLSX export and screen readers see each row exactly as without merging — a filter that drops a run's first row leaves the rest of the run labelled, and an export pivots. Rows are compared in display order, so sort by the merged column (or keep the server's order) for runs to form. The value is drawn again on the first row in view and on the first row below frozen rows, so scrolling or paging through a run never hides it. With `true`, empty values (`null`, `undefined`, `''`) never merge.

### Rows in Groups

A long list reads faster in sections — orders by how soon they are due, tasks by state. `groupBy` draws each group under
a header line with its row count, and the header of the group you are reading stays at the top while its rows scroll past.

```typescript
table.groupBy = {
  key: 'dueBucket',                                    // a column key, or (row) => string
  label: (group) => DUE_LABELS[group.key],             // defaults to the key
  summary: (group) => money(group.rows.reduce((sum, row) => sum + row.amount, 0)),
  height: 28,                                          // px — defaults to the row height
};
```

- Groups stand in the order `data` first names them. Sorting orders the rows inside each group and never moves a group, so
  hand the data over in the order the groups should read.
- A group a filter emptied draws no header; `group.rows` and the count are the rows in view.
- Only the rows and headers in view are in the DOM, as without groups. Selection, the keyboard, copying and export see the
  rows alone — a header line is not a row of data. The arrow keys step over it.
- A `mergeRepeated` run ends at a header. While grouped, `frozenRows` is not drawn and rows are not dragged into a new order.
- In the cards layout each group's cards follow its header.
- Style the line with `::part(group-header)`, `::part(group-label)`, `::part(group-count)` and `::part(group-summary)`;
  `--ft-group-header-bg` sets its surface (the header's, by default).

To screen readers a header line is a row of the grid holding one row header that spans the columns; `aria-rowcount` and
each row's `aria-rowindex` count the header lines.

### A list with a row cursor

A read-only list that shows the row you are on somewhere beside it — a preview pane, a detail drawer — wants the row marked,
not a cell. `cursor="row"` reads the grid that way:

```html
<flex-table cursor="row" selectable row-key="id"></flex-table>
```

```typescript
table.editable = false;
table.addEventListener('cell-select', (e) => showPreview(e.detail?.id));   // which row the cursor is on
table.moveCursorTo(rows[0].id);                                            // put it on a row yourself
```

- The whole row is tinted with a bar at its start (`--ft-current-row-bg`, `--ft-active-color`); no cell ring, no cell range.
- **Up** / **Down** move it, **Home** / **End** go to the first and last row, **PageUp** / **PageDown** a screenful. **Left** / **Right** are left to the scroller. **Tab** leaves the list — it is one stop. **Enter** and a click fire `row-activate` (`via` tells which) — a list with a preview beside it opens the row on `via: 'keyboard'` and lets the click only move the cursor.
- With `selectable`: **Space** ticks the row, **Shift+Up** / **Shift+Down** tick the rows passed over.
- `moveCursorTo(id)` puts the cursor on a row, scrolls it into view and fires `cell-select`; `moveCursorTo(null)` takes it
  away. It answers `false` when the row is not in view (a filter hides it). It works with a cell cursor too.

The cursor and the ticked rows are two things: the cursor is where you are reading, the ticks are what an action will take.

A list rarely wants the ⋮ button standing in every header: `flex-table::part(column-menu-button) { opacity: 0; }` quiets it
(bring it back on `:hover` / `:focus-within`). The column menu still opens from the header's context menu and the keyboard.

The sort mark in a header is drawn from two tokens — give your own marks, and size or colour them through the part
`sort-indicator`. The direction itself is said by `aria-sort`; the mark is not part of the header's name.

```css
flex-table { --ft-sort-asc-mark: '↑'; --ft-sort-desc-mark: '↓'; }
flex-table::part(sort-indicator) { font-size: 13px; }
```

### When there are no rows

With nothing to show the table keeps its header and writes one line (`empty-message`, or `no-matching-message` when a
filter hides every row). Put your own there with the `empty` slot — an empty state with the way out:

```html
<flex-table>
  <div slot="empty">
    <h3>No orders match "han"</h3>
    <button>Clear the search</button>
  </div>
</flex-table>
```

The slotted element owns the space (no padding, nothing centred for it); `::part(empty)` styles it either way.

## Methods

### Row Operations

| Method | Returns | Description |
|--------|---------|-------------|
| `addRow(row?, index?)` | `DataRow \| null` | Add a row. Returns `null` if `maxRows` reached |
| `deleteRows(indices?)` | `void` | Delete rows by data index. Without indices: the checked rows when `selectable` (none checked — nothing), otherwise the rows of the cell selection |
| `updateRows(changes)` | `void` | Batch update cells as single undo action. `changes: Array<{ row, key, value }>` |
| `refreshData()` | `void` | Force re-render after in-place data mutation |

### Column Operations

| Method | Returns | Description |
|--------|---------|-------------|
| `addColumn(def, index?)` | `ColumnDefinition` | Add column at position (default: end) |
| `deleteColumn(key)` | `void` | Remove column + cleanup filters/sort/widths. Row objects keep that key's values (undo restores the column with them); delete the key from `data` yourself if you need it gone |
| `moveColumn(key, newIndex)` | `void` | Reorder column to target index (clamped) |
| `getColumnWidth(key)` | `number \| undefined` | Get internal resize width for column |
| `selectColumn(colIndex)` | `void` | Select entire column (range selection) |

### Row Selection

| Method | Returns | Description |
|--------|---------|-------------|
| `selectAll()` | `void` | Select every row in view, after filtering (multi mode only). Rows on other pages stay as they are |
| `deselectAll()` | `void` | Deselect every row, on every page |
| `selectWhere(predicate)` | `void` | Add the rows in view for which `predicate(row, dataIndex)` is true |
| `setSelection(ids)` | `void` | Replace the selection with these row ids. The same set again does nothing and fires nothing |
| `getFilteredRows()` | `DataRow[]` | The rows the table shows, in view order — `data` after the filters and the sort (what a column `aggregate` summarizes). In server mode, `data` |
| `getSelectedRows()` | `DataRow[]` | The selected rows `data` holds, in `data` order — the same shape as `u-rich-table`'s. Every selected id (all pages) is `selectedRowIds`; positions come with `selection-change` (`selectedIndices`) |
| `getRowId(row)` | `string` | The id selection keeps for a row |
| `moveCursorTo(id)` | `boolean` | Put the cursor on the row with that id, scroll it into view and fire `cell-select`; `null` takes the cursor away. `false` when the row is not in view |
| `selectedRowIds` (getter) | `ReadonlySet<string>` | Ids of the selected rows, all pages (a copy) |

Row selection is kept by **row id**, not by position, so a checkmark stays on its row through sorting, filtering, inserts and deletes. The id is the row's `row-key` field — `_id` by default, the same field `u-rich-table` reads — or the result of a `rowKey` function:

```ts
table.rowKey = 'orderNo';                       // or: table.rowKey = (row) => `${row.site}/${row.no}`
```

A keyed row stays selected when `data` is replaced, so in a server-paged grid the selection spans pages (`selectedRowIds` names them all; `getSelectedRows()` holds the ones on this page). A row without a key is named by the row object itself (a session-local id `#n`): it follows the row while the same object is in `data` and leaves the selection when it is gone. Set `clear-selection-on-data-change` when every new `data` should start a new selection (a new search):

```html
<flex-table selectable clear-selection-on-data-change></flex-table>
```

Default is `false`, matching `clear-undo-on-data-change`.

### Filtering

| Method | Returns | Description |
|--------|---------|-------------|
| `setFilter(key, filter)` | `void` | Set column filter. `filter` is a **`FilterModel`** (what the filter popover builds — it shows in the popover, travels in `filter-change` and `filters`, and a server source turns it into `$filter`) or a bare `predicate: (value, row) => boolean` (the escape hatch: no model). A model that filters nothing (empty text) removes the filter |
| `removeFilter(key)` | `void` | Remove filter for a column |
| `clearFilters()` | `void` | Remove all filters |
| `getViewState()` | `TableViewState` | The view as plain JSON — `columns` (in display order: `key`, `width`, `hidden`, `pinned`), `sort`, `filters`. Keep it anywhere (profile, `localStorage`, URL); `view-state-change` says when. Filters set with a bare predicate have no model and are not in it |
| `applyViewState(state)` | `void` | Puts a saved view back. Every part is optional; columns the state does not name keep their order and follow the named ones, names the table no longer has are skipped with a warning. Quiet (no events). In server mode the sort and filters are shown, not applied to rows — fetch with `getViewState()` |

### Export

| Method | Returns | Description |
|--------|---------|-------------|
| `exportToString(format, options?)` | `string \| Uint8Array` | Export to `'csv'` / `'tsv'` / `'json'` (a string) or `'xlsx'` (bytes, uncompressed). Pass `{ selectionOnly: true }` for selection range, or `{ rows }` to export rows the table does not hold (see below) |
| `exportToBlob(format, options?)` | `Promise<Blob>` | The same export as a `Blob` of the format's MIME type — `'xlsx'` is DEFLATE-compressed |
| `exportToFile(format, filename?, options?)` | `Promise<void>` | Export and trigger browser file download (`'xlsx'` compressed). CSV/TSV start with a UTF-8 BOM and mark texts that read as a formula — pass `{ bom: false, escapeFormulas: false }` for a file another program loads |

What goes into the file:

- **Values**: the raw value of each visible column, or the column's `exportValue(value, row)` when it has one — e.g. a
  status code shown as a label: `{ key: 'status', render: …, exportValue: (v) => statusLabel(v) }`.
- **Dates**: in XLSX a `date`/`datetime` column is a date cell — a `Date`, or an ISO string as JSON sources (OData) send
  it (`YYYY-MM-DD` is that day; a full ISO string is read with its offset), the same rule the cells display with. The
  cell holds the wall-clock time the table shows. In CSV/TSV (and a copied range) the same date is wall-clock text —
  `YYYY-MM-DD` in a `date` column, `YYYY-MM-DD HH:mm:ss` otherwise — which spreadsheets read as a date. JSON keeps
  `Date` values as ISO instants. A string that does not read as a date stays text.
- **Formats**: in XLSX a column's string `format` becomes the cell's number format, so the file shows what the list shows
  (`'#,##0;[Red](#,##0)'` stays a red parenthesised negative, `'#,##0원'` keeps its unit, a date pattern such as
  `'yyyy/MM/dd'` is translated to the spreadsheet's tokens). The cell still holds the raw number or date — sums and
  sorting in the spreadsheet work. Without a `format`, a `date` column is `yyyy-mm-dd` and a `datetime` column
  `yyyy-mm-dd hh:mm:ss`. A function `format` has no spreadsheet equivalent — use `exportValue` for text.
- **BOM**: `{ bom: true }` starts CSV/TSV with a UTF-8 byte order mark so Excel on a non-UTF-8 system code page reads
  non-ASCII text correctly — the default for `exportToFile`, off for `exportToString`/`exportToBlob`.
- **Formulas**: a spreadsheet runs a CSV cell that opens with `=`, `+`, `-` or `@`, so a text someone typed into your app
  can run on the computer of whoever opens the file. `{ escapeFormulas: true }` puts an apostrophe before such a text or
  header in CSV/TSV (numbers such as `-5` and `+82` stay) — the default for `exportToFile`, off for
  `exportToString`/`exportToBlob`. `importFromFile` takes the apostrophe off again. In XLSX a text is a text cell and never
  runs, with no mark to see: prefer it for a file people open. Copying cells to the clipboard adds no mark.

The table exports the rows it holds — the filtered rows in sort order, or the selection. **A server-paged table
(`data-mode="server"`) holds one page**, so its export is one page. To export what the list shows — the whole result
of the current sort, search and filter — read it from the source and hand it to the table, which keeps its own
columns and formats:

```ts
import { RowLimitError } from '@iyulab/flex-table/odata';

try {
  const rows = await orders.fetchAll({ maxRows: 50_000 });   // follows @odata.nextLink to the end
  await table.exportToFile('xlsx', 'orders.xlsx', { rows });
} catch (e) {
  if (e instanceof RowLimitError) showMessage(e.failure.message); // more rows than maxRows — nothing is cut silently
  else throw e;
}
```

Without a table, `exportDataBlob(rows, columns, format, { bom, escapeFormulas })` and `downloadBlob(blob, filename)` do the
same — `exportData` stays synchronous and writes XLSX uncompressed. Import them from `@iyulab/flex-table/export`, which
registers no element (the root entry has them too).

### Import

`importFromFile(file)` reads an `.xlsx`, `.csv` or `.tsv` file into `data` (undoable) — also what dropping a file on a
table with `import-enabled` does. The first row is the header: each header goes to the column whose `label` — or one
of its `importAliases` — it matches, exactly first, then ignoring case and surrounding spaces. Each cell is read as its
column's type, the same way pasting reads it. A CSV may be separated by commas or semicolons; the byte-order mark an
export starts with is not part of the first header, so an exported file reads back as it was.

A CSV that is not UTF-8 — what a spreadsheet program writes as plain «CSV» — is read in the encoding of the browser's
language; pass `{ encoding: 'euc-kr' }` for another one. A file that cannot be read throws a `SheetFileError` whose
`problem` is `'encrypted'` (a password), `'old-format'` (`.xls`), `'unsupported'` or `'damaged'`.

Nothing is dropped silently. The returned report — the same object `data-import` carries — says what did not come in:

```ts
const report = await table.importFromFile(file); // null for a file type it does not read
// { count: 120,
//   unmatchedHeaders: ['비고2'],                          // their values were not imported
//   missingColumns: ['since'],                            // empty in every imported row
//   coercionFailures: [{ row: 4, key: 'qty', raw: 'many' }] } // the cell keeps its text
```

A boolean column reads `true`/`false`/`1`/`0`, the locale's true/false labels and its words (`flexTableLocale` keys
`booleanTrueWords`/`booleanFalseWords` — `yes,y`/`no,n` in English, `예,네`/`아니오,아니요` in Korean); any other text
stays text and is reported, rather than becoming `false`.

```ts
{ key: 'code', label: '관리번호', importAliases: ['관리 번호', 'Asset no.'] } // a template a person made
```

To let a person say which column is which before anything comes in, read the file by itself. Neither function registers an
element or touches a table:

```ts
import { readSheetFile, sheetToRows } from '@iyulab/flex-table/export';

const sheet = await readSheetFile(file); // { headers: ['Doc no.', 'Dept'], rows: [['A-1', 'Legal'], …] } — texts as they are
// …the person picks a column for each header; put the picked column's label in its place ('' leaves the header out)
const { rows, report } = sheetToRows({ ...sheet, headers: picked }, columns);
```

## Events

All events use `CustomEvent` with `bubbles: true, composed: true`. They are typed: `FlexTableEventMap` maps
each name to its `CustomEvent<detail>`, and `addEventListener` on a `FlexTable` (for example from
`document.querySelector('flex-table')`) uses it — `table.addEventListener('sort-change', (e) => e.detail.criteria)`
type-checks without a cast. The React wrapper's `on*` props carry the same types.

### Cell Events

| Event | Detail | Description |
|-------|--------|-------------|
| `cell-select` | `{ row, col, id }` or `null` | Cell focus changed (`null` when no cell is active). `row`/`col` are visible positions, `id` the row's id. Fires when keyboard focus arrives on the grid too — it is focus, not a choice: open rows on `row-activate` |
| `cell-edit-start` | `{ row, col, key, value }` | Cell editing started |
| `cell-edit-commit` | `{ row, col, key, oldValue, newValue }` | Cell value committed |
| `cell-edit-cancel` | `{ row, col }` | Cell edit cancelled (Escape, or its row left `data`). `row` is the data index (`-1` once the row is gone) |
| `validation-error` | `{ row, col, key, value, error }` | Cell validator rejected value, or a `number` cell got text that is not a number |

### Data Events

| Event | Detail | Description |
|-------|--------|-------------|
| `row-add` | `{ row, index }` | Row added |
| `row-delete` | `{ indices, rows }` | Rows deleted |
| `row-activate` | `{ row, id, via, index, col, key }` | "Open this row" (e.g. navigate to a detail view): a plain click on a body cell (`via: 'click'`), or Enter on a non-editable cell (`via: 'keyboard'`). Not a Shift / Ctrl / Cmd click (those extend the selection), the click that ends a drag, or a click on a control the cell renders (a link, a button). The grid's own contract — its Enter handler keeps the keystroke from reliably reaching a listener the host attaches to the same element |
| `batch-update` | `{ changes: [{ row, key, oldValue, newValue }] }` | Batch update applied |
| `row-reorder` | `{ from, to }` | Row dragged to a new place (data indices) |
| `data-import` | `ImportReport` — `{ count, unmatchedHeaders, missingColumns, coercionFailures }` | Rows imported from a file (see Import) |
| `fill-handle-apply` | `{ sourceRange, targetRange, cells }` | Fill handle wrote `cells` (`{ dataRow, key, oldValue, newValue }`) |
| `find-replace` | `{ type, cells }` | Replace (`type: 'replace'`) or replace-all from the find panel; `cells` are `{ row, col, oldValue, newValue }` with `col` the column key |
| `comment-change` | `{ dataIndex, id, colKey, text }` | Cell comment set, changed or removed (`text: null`). Comments stay on their rows (`id`) when rows move |

### Column Events

| Event | Detail | Description |
|-------|--------|-------------|
| `column-add` | `{ column, index }` | Column added |
| `column-delete` | `{ column, key, index }` | Column removed |
| `column-reorder` | `{ key, oldIndex, newIndex }` | Column moved |
| `column-resize` | `{ key, width, colIndex }` | Column resized (drag, auto-fit, or keyboard) |
| `column-select` | `{ colIndex, key, rowCount }` | Entire column selected |
| `column-visibility-change` | `{ key, hidden }` | Column hidden or shown |
| `view-state-change` | `{ reason, state }` | The view changed by an act — column moved, resized (a drag reports once, when it ends; the keyboard and auto-fit report each step — debounce before saving), shown/hidden, sort or filter. `state` is `getViewState()`; `reason` is `column-order`, `column-width`, `column-visibility`, `sort` or `filter` |
| `header-context-menu` | `{ key, label, x, y }` | Right-click on a column header |

### Sort & Filter Events

| Event | Detail | Description |
|-------|--------|-------------|
| `sort-change` | `{ criteria: [{ key, direction }] }` | Sort criteria changed |
| `filter-change` | `{ keys, filteredCount, filters, unmodeled }` | Filter added/removed. `filters` are the models by column key; `unmodeled` names keys filtered by a bare predicate (not in `filters`) |
| `filter-error` | `{ error, row, filterKey }` | Filter predicate threw an error |

### Selection Events

| Event | Detail | Description |
|-------|--------|-------------|
| `selection-change` | `{ selectedIds, selectedIndices, selectedRows }` | Row checkbox selection changed — `selectedIds` covers every page, `selectedRows` the rows `data` holds |

### Clipboard Events

| Event | Detail | Description |
|-------|--------|-------------|
| `clipboard-copy` | `{ range, text }` | Range copied as TSV |
| `clipboard-cut` | `{ range, text }` | Range cut as TSV |
| `clipboard-paste` | `{ changes, addedRows }` | Data pasted from clipboard |
| `clipboard-error` | `{ action, error }` | Copy (`action: 'copy'`) could not put the text on the clipboard — no `clipboard-copy`/`clipboard-cut` follows and a cut clears nothing — or paste (`'paste'`) could not read it |

### State Events

| Event | Detail | Description |
|-------|--------|-------------|
| `undo-state-change` | `{ canUndo, canRedo }` | Undo/redo availability changed |
| `context-menu` | `{ x, y, row, col, key, value, rowData }` | Right-click on a cell, or Shift+F10 / the context-menu key on the active cell. Cancelable — `preventDefault()` suppresses the built-in menu |

## CSS Custom Properties

All colors and styles are customizable via CSS custom properties.

**Two levels, pick whichever fits.** Since 0.22.0 every `--ft-*` colour is derived from
the `@iyulab/components` design tokens, so if you already load that token sheet the table
follows your brand with no per-table configuration:

```ts
import { Theme } from '@iyulab/components';
Theme.accent('#7b1fa2');   // the table's accent, selection and boolean markers follow — so do the buttons and shell
```

In CSS alone, set both steps: `--u-primary-color` (surfaces) and `--u-primary-color-strong` (text and lines on the page).

Override an individual `--ft-*` when you want the table to differ from the rest of the app:

```css
flex-table {
  --ft-font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;  /* --u-font-base */
  --ft-font-size: 14px;                                                     /* --u-density */

  /* Surfaces and text            derived from */
  --ft-bg: #fff;                     /* --u-bg-color */
  --ft-text-color: #202124;          /* --u-txt-color */
  --ft-border-color: #e0e0e0;        /* --u-border-color */
  --ft-header-bg: #f8f9fa;           /* --u-bg-color-raised */
  --ft-group-header-bg: #f8f9fa;     /* --ft-header-bg */
  --ft-header-hover-bg: #e8eaed;     /* --u-bg-color-active */
  --ft-header-text-color: #202124;   /* --u-txt-color */
  --ft-row-even-bg: #fff;            /* --u-bg-color */
  --ft-row-odd-bg: #fafafa;          /* --u-bg-color-raised */
  --ft-row-hover-bg: #f0f4ff;        /* --u-bg-color-hover */
  --ft-row-odd-hover-bg: #f0f4ff;    /* --u-bg-color-raised-hover — odd row's hover, independent of --ft-row-hover-bg */
  --ft-editor-bg: #fff;              /* --u-input-bg-color */
  --ft-sort-indicator-color: #5f6368;/* --u-txt-color-weak */
  --ft-sort-asc-mark: '▲';           /* the sort marks — any string */
  --ft-sort-desc-mark: '▼';
  --ft-empty-color: #5f6368;         /* --u-txt-color-weak */

  /* Accent */
  --ft-active-color: #1a73e8;        /* --u-primary-color-strong */
  --ft-selection-bg: #e8f0fe;        /* --u-primary-bg-color */
  --ft-current-row-bg: #e8f0fe;      /* --ft-selection-bg — the row under a row cursor */
  --ft-selection-color: #1a73e8;     /* --u-selection-color — the row checkboxes */
  --ft-bool-color: #2196f3;          /* --u-primary-color-strong */

  /* State overlays — these are translucent on purpose, so the row striping and
     selection underneath stay visible. Set the *-color and the background follows. */
  --ft-invalid-color: #d93025;       /* --u-danger-color-strong */
  --ft-drop-color: #1a73e8;          /* --u-primary-color-strong */
  --ft-find-color: #f9a825;          /* --u-warning-color */
}
```

### Density and header hierarchy

Since 0.23.0 the vertical rhythm and the header's typographic weight are adjustable, so a
table can be matched to the other tables on the page:

```css
flex-table {
  --ft-row-height: 32px;           /* body row height */
  --ft-cell-padding-block: 6px;    /* text placement inside that height */
  --ft-cell-padding-inline: 12px;
  --ft-header-font-size: 14px;     /* defaults to --ft-font-size */
  --ft-header-font-weight: 600;
}
```

The grid is virtualised — rows are positioned at `index × rowHeight` — so it reads
`--ft-row-height` and places the rows itself. When the value changes, for example because the
application switches its density by an attribute on the root, the rows follow and the row in
view stays in view. The `rowHeight` property (or the `row-height` attribute) always wins over
the token, and a value in any unit other than `px` is ignored.

⚠ **Row height is fixed, and padding places the text within it.** Cells are single-line
(`nowrap` + ellipsis) by design. If you reduce `--ft-row-height`, reduce
`--ft-cell-padding-block` to match — keep `padding-block × 2 + line box ≤ row-height`, or
the text is clipped at the bottom.

**Without the token sheet nothing changes.** Every reference carries the literal above as
its fallback, and the built-in dark theme (`prefers-color-scheme` or `theme="dark"`) still
applies — the table remains usable standalone. Referencing the tokens does not add a
package dependency; CSS custom properties are resolved at render time, not imported.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Arrow keys | Navigate cells (ArrowUp from the first row moves onto the header row) |
| Tab / Shift+Tab | Move to next/previous cell; past the last (before the first) cell, leave the table |
| Enter / F2 | Start editing (Enter on a non-editable cell fires `row-activate`) |
| Typing a printable character | Start editing an editable cell with that character |
| Escape | Cancel edit / clear selection / close the find panel |
| Home / End | Row start/end |
| Ctrl+Home / Ctrl+End | Table start/end |
| Shift+Arrow / Shift+Click | Extend selection range |
| Shift+Space | Select / deselect the active cell's row (when `selectable` — the row checkboxes are not Tab stops) |
| Ctrl+C / Ctrl+X | Copy/Cut selection as TSV |
| Ctrl+V | Paste TSV data |
| Ctrl+D / Ctrl+R | Fill down / fill right |
| Ctrl+F / Ctrl+H | Find / find and replace |
| Delete / Backspace | Clear selected cells |
| Ctrl+Z | Undo |
| Ctrl+Shift+Z / Ctrl+Y | Redo |
| Alt+ArrowLeft / Alt+ArrowRight | Resize current column (±20px) |
| Ctrl+Click header | Select entire column |
| ArrowLeft / ArrowRight / Home / End (header row) | Move along the header; ArrowDown returns to the first row |
| Enter / Space (header row) | Sort the column (ascending → descending → none); with Shift, add it to the sort |
| Alt+ArrowDown or the context-menu key (header row) | Open the column menu |
| Shift+F10 or the context-menu key (a body cell) | Open the cell menu (`show-context-menu`) at the active cell / fire `context-menu` |
| Enter / Space on a column menu button | Open the column menu |
| ArrowUp / ArrowDown / Home / End (column menu) | Move between menu items |
| Escape (column menu) | Close the menu and return focus to where it was opened from |

The table is one Tab stop: keyboard focus arriving on it activates the first cell (the first header cell
when there are no rows), and the column menu buttons and row checkboxes are reached by keys, not Tab.
While the table has the focus, the focus sits on the active cell (or header cell) itself — `document.activeElement`
is the table, and its `shadowRoot.activeElement` is that cell.

## Localization

The text the table draws itself — filter menus, the find-and-replace panel, the column menu, the
empty-state message — resolves through a locale namespace. English and Korean ship with the package
and follow whatever locale `@iyulab/components` has active:

```ts
import { Locale } from '@iyulab/components/utilities/locale'; // the barrel would register every component

Locale.set('ko');   // the table's own chrome follows
```

Register another language, or reword the built-in strings, through the exported namespace. Partial
tables are merged, so you only pass the keys you want to change:

```ts
import { flexTableLocale, type FlexTableMessageKey } from '@iyulab/flex-table';

flexTableLocale.register('ja', {
  contains: '含む',
  startsWith: '前方一致',
  matchCase: '大文字と小文字を区別',
});

flexTableLocale.register('en', { replaceAll: 'Replace everything' });  // reword one string
```

The keys are grouped by where they appear: the column header and its menu, the items inside that
menu, the cell context menu, cell comments, the filter panel, find-and-replace, and the import drop
target. **`FlexTableMessageKey` is the list** — it is exported, so your editor completes it and a
misspelled key is a type error rather than a string that silently falls back to its own name.

> This paragraph used to enumerate every key by hand. It went stale once, and a hand-copied list is
> the only thing here that can: the type cannot. If you want the full set, hover `FlexTableMessageKey`
> or open `src/locale.ts`.

Three of those keys name a column, and word order differs between languages, so they carry a
`{header}` placeholder rather than being assembled by concatenation:

```ts
flexTableLocale.register('ja', {
  columnMenuFor: '{header} の列メニュー',  // the column menu button's accessible name
  columnMenuRegion: '{header} 列',                    // the open menu's accessible name
  showColumn: '{header} を表示',                  // "show this hidden neighbour again"
});
```

The filter operators `AND` and `OR` are not in the table, and neither are the glyphs that stand in
for icons. They read the same in every language, and translating them makes them harder to
recognise rather than easier.

## Accessibility

The baseline is **WCAG 2.2**. The table lists what this package **measures in tests** — it is not a
conformance claim for the success criteria it does not list.

| Success criterion | Guarantee | Measured by |
|---|---|---|
| SC 2.5.8 Target Size (Minimum) | Sortable headers, column menu buttons, the open column menu, the open filter dropdown (text and number), the find/replace bar, the cell context menu and row selection checkboxes are at least 24×24 CSS px or meet the spacing exception (24px between centers, counting the neighbouring resize handles), and are actually hit at that position. Two small targets use the equivalent-control exception: the 6px column resize handle (every resize is also in the column menu) and the hidden-column marker (its column menu offers **Show: …**) | `tests/browser/target-size.browser.test.ts` (real Chromium) |
| SC 2.1.1 Keyboard (pointer-cursor check) | Nothing the grid renders shows a pointer cursor without being an interactive element. Sorting by header click also has a keyboard path — the column menu's **Sort ascending** / **Sort descending** (the check alone cannot see that, because the header cell wraps the menu button) | `tests/browser/target-size.browser.test.ts` · `src/flex-table.test.ts` |
| SC 2.4.3 Focus Order · SC 2.1.2 No Keyboard Trap | The column filter is a dialog named for its column: opening it from the column menu moves focus into it, Tab and Shift+Tab cycle inside it, and Escape closes it and returns focus to that column's menu button (Escape is the way out) | `tests/browser/column-menu.browser.test.ts` |
| SC 2.5.7 Dragging Movements | Resizing never requires a drag — the column menu's **Auto-fit width**, **Wider** and **Narrower** are single clicks | `tests/browser/column-menu.browser.test.ts` |
| SC 1.3.1 Info and Relationships (virtualized grid) | Only the visible rows and columns are in the DOM, so every row carries `aria-rowindex` and every cell `aria-colindex` (1-based, in display order), and the grid's `aria-rowcount` / `aria-colcount` give the full size — the header row is row 1, data rows start at 2, and the footer row (if any) is last. The selection checkbox and the row number are cells of the row too, and come first in `aria-colindex`. A screen reader announces "row 621 of 10001" after scrolling instead of counting the rows that happen to be rendered. The footer row's cells are grid cells | `tests/browser/aria-grid-index.browser.test.ts` |

Not yet measured: the boolean and date filter dropdowns and the comment popup. Color contrast comes
from the `@iyulab/components` tokens this package reads.

For **KWCAG 2.2** (the Korean web accessibility standard), the `@iyulab/components` README has a table of all 33 check items — which are guaranteed by a test across the sibling packages, which are shared with the app, and which do not apply: [KWCAG 2.2 대응표](https://github.com/iyulab/node-components#kwcag-22-대응표).

## Usage Guide

### React

Install peer dependencies and import the React wrapper:

```bash
npm install @iyulab/flex-table @lit/react react
```

```tsx
import { FlexTableReact } from '@iyulab/flex-table/react';

function App() {
  const columns = [
    { key: 'name', label: 'Name', type: 'text' },
    { key: 'age', label: 'Age', type: 'number' },
  ];

  const data = [
    { name: 'Alice', age: 30 },
    { name: 'Bob', age: 25 },
  ];

  return (
    <FlexTableReact
      columns={columns}
      data={data}
      showRowNumbers
      onCellEditCommit={(e) => console.log('Edited:', e.detail)}
      onSortChange={(e) => console.log('Sort:', e.detail)}
    />
  );
}
```

All `<flex-table>` properties are available as React props, and all custom events are mapped to `on*` callbacks (e.g., `cell-edit-commit` → `onCellEditCommit`).

#### Imperative API via `ref`

`FlexTableReact` forwards `ref` to the underlying `FlexTable` custom element instance, so all [Methods](#methods) (`addRow`, `deleteRows`, `selectAll`, `setFilter`, etc.) are reachable without re-rendering the whole table:

```tsx
import { useRef } from 'react';
import { FlexTableReact, type FlexTable } from '@iyulab/flex-table/react';

function App() {
  const tableRef = useRef<FlexTable>(null);

  return (
    <>
      <button onClick={() => tableRef.current?.addRow({ name: '', age: 0 })}>Add row</button>
      <button onClick={() => tableRef.current?.deleteRows()}>Delete selected</button>
      <FlexTableReact ref={tableRef} columns={columns} data={data} selectable />
    </>
  );
}
```

#### Typed rows (generics)

`FlexTableReact` and `ColumnDefinition` are generic over your row type — no `as unknown as` casts needed in `data`, `columns`, or callbacks:

```tsx
import { FlexTableReact, type ColumnDefinition } from '@iyulab/flex-table/react';

interface Order {
  id: string;
  total: number;
  currency: string;
}

const columns: ColumnDefinition<Order>[] = [
  { key: 'id', label: 'ID' },
  { key: 'total', label: 'Total', render: (_value, row) => `${row.total} ${row.currency}` },
];

<FlexTableReact<Order> data={orders} columns={columns} />
```

Omitting the type argument defaults to the previous `DataRow` (`Record<string, unknown>`) behavior — fully backward compatible.

### Custom Editor

The `editor` callback lets you provide a fully custom editing UI. The component reads `.value` from the element with class `ft-editor` when committing.

```typescript
import { html } from 'lit';

table.columns = [
  {
    key: 'color',
    label: 'Color',
    type: 'text',
    editor: (value) => html`
      <input class="ft-editor" type="color" .value=${String(value ?? '#000000')}
        @blur=${(e) => e.target.dispatchEvent(new Event('change', { bubbles: true }))}
        @keydown=${(e) => {
          if (e.key === 'Escape') e.target.blur();
        }}>
    `,
  },
];
```

**Key rules:**
- Must include an element with class `ft-editor` — the component reads its `.value` on commit
- Clicking another cell auto-commits the editor
- For Enter/Escape support, handle `@keydown` in your template
- For blur-to-commit, handle `@blur` in your template

### Validation

Use the `validator` callback to validate input before committing. Returns `null` if valid, or an error message:

```typescript
table.columns = [
  {
    key: 'age',
    label: 'Age',
    type: 'number',
    validator: (value) => {
      const n = Number(value);
      if (n < 0 || n > 150) return 'Age must be 0–150';
      return null;
    },
  },
];
```

When validation fails, the cell displays a red border for 3 seconds and the `validation-error` event fires.

`validator` (and `autocomplete: 'strict'`) check what is entered in the cell's editor. A block edit — paste, fill, Delete, cut,
replace — writes its cells without them, as spreadsheets do (a paste carries data that already exists elsewhere); use `editable`
below to keep a cell from changing at all.

### Cells that lock with their row

A validator answers «is this value acceptable». Whether a cell may change at all is a separate
question — answer it with `editable`, which takes a function of the row when the answer depends on the
row's state (a shipped order's quantity, a total row):

```typescript
table.columns = [
  { key: 'qty', label: 'Qty', type: 'number', editable: (row) => row.status !== 'shipped' },
];
```

A cell for which it returns `false` opens no editor (double-click, Enter, F2, typing), takes no paste,
fill, Delete, cut or replace — a block edit writes the cells around it and leaves it — and is
`aria-readonly`. Enter on it fires `row-activate`, as on any read-only cell. Programmatic writes
(`updateRows`, `data`) are not gated. The table-wide `editable` still applies first.

### Pinned Columns

Freeze columns on either side during horizontal scroll:

```typescript
table.columns = [
  { key: 'id', label: 'ID', pinned: 'left' },
  { key: 'name', label: 'Name' },
  // ... many columns ...
  { key: 'actions', label: 'Actions', pinned: 'right' },
];
```

### Data Mutation

The `data` property uses in-place mutation for performance. Direct changes to data objects are **not** automatically detected:

```typescript
// Will NOT trigger re-render:
table.data[0].name = 'Alice';

// Options to trigger re-render:
table.refreshData();             // Force re-render
table.updateRows([               // Recommended — includes undo support
  { row: 0, key: 'name', value: 'Alice' }
]);
```

Use `updateRows()` for programmatic edits — it provides undo/redo and dispatches the `batch-update` event.

### Built-in Filter UI

Enable with `show-filters` attribute. Each column menu (the `⋮` button in the header) then offers **Filter…**,
which opens that column's filter dropdown, and **Clear filter** while the column is filtered. The menu
button is highlighted while its column has an active filter.

- **text**: case-insensitive substring search
- **number**: min/max range inputs
- **boolean**: All / True / False select
- **date**: **From** and **To** `u-date-picker`s (`@iyulab/components`) — the cell editor's control, so the
  bounds read and show `YYYY-MM-DD` in every browser language, with a calendar beside each. Either
  bound may stay empty; the end day is inclusive, and each calendar stops at the other bound.
- **datetime**: the same pickers with a time (`YYYY-MM-DD HH:mm`)

A bound applies when it is committed — Enter, leaving the box, or a day picked in its calendar. While a
calendar is open, Escape closes the calendar; the next Escape closes the filter.

Filters set via the UI and the programmatic API (`setFilter()`) share the same filter state — and the same **filter model**: text `{ mode, value }`, number `{ conditions: [{ op, value }], join }`, date `{ from, to }`, boolean, blank cells, and «this value» (`equals`). Filter dropdowns automatically flip upward when near the viewport bottom.

### Server-Side Mode

Set `data-mode="server"` to disable client-side sorting/filtering. The component dispatches `sort-change` and `filter-change` events but does not recompute data — your server provides pre-sorted/filtered data:

```typescript
table.dataMode = 'server';
table.addEventListener('sort-change', (e) => {
  fetchData({ sort: e.detail.criteria }).then(data => {
    table.data = data;
  });
});
```

A server needs the filters, not the predicates. Hand them over as models:

```typescript
table.addEventListener('filter-change', (e) => {
  fetchData({ filters: e.detail.filters }).then((data) => { table.data = data; });
});
// restoring a saved state: quiet, and the popovers show it
table.filters = savedFilters;
```

`useODataSource` and the in-memory `useArraySource` take them for you — `onFilterChange={source.onFilterChange}` (or `source.setFilters(e.detail.filters)`) — and the OData source turns them into `$filter` (see below).

### OData Source Hook (React)

`useODataSource(url, options)` fetches paginated/sorted/filtered data from an OData v4 endpoint and returns props ready to bind to `<FlexTableReact dataMode="server" ...>`.

```tsx
import { useODataSource } from '@iyulab/flex-table/react';

const source = useODataSource('/api/orders', {
  pageSize: 20,
  fetcher: httpClient.fetch,          // custom transport, e.g. an HttpClient instance
  onUnauthorized: () => navigate('/login'),
});
```

| Option | Default | Description |
|---|---|---|
| `pageSize` | `20` | Rows per page |
| `defaultOrderBy` | — | Initial `$orderby` (e.g. `'name asc'`) |
| `initialPage` | `0` | Initial page, **zero-based** — the same axis as the returned `page`/`setPage`, and `$skip` is `page * pageSize` |
| `initialSearch` | `''` | Initial search term |
| `initialSort` | — | Initial sort as `SortCriteria[]`. Takes precedence over `defaultOrderBy` — it is the shape `onSortChange` hands you, so a stored sort round-trips without re-serializing it |
| `fixedFilter` | — | Filter always applied in addition to search. Changing it resets the page to 0 — see below |
| `expand` | — | `$expand` — referenced records to fetch with each row: `'Customer($select=Name),Owner'` or `['Customer', 'Owner']`. A column reads one with a dot-path key (`key: 'Customer.Name'`), and its server sort is `$orderby=Customer/Name`. The page reads and `fetchAll` send the same value |
| `select` | — | `$select` — the properties to fetch; all when omitted |
| `baseUrl` | `window.location.origin` | Override the request origin (proxy/BFF setups) |
| `fetcher` | global `fetch` | Custom transport — pass a wrapper that injects auth headers |
| `onUnauthorized` | — | Called on `401` responses, before the generic error is set. A `403` (signed in, not permitted) does not call it — it surfaces as `error` |
| `enabled` | `true` | While `false`, no request is made and `loading` stays `true` — see below |

`fetcher`/`onUnauthorized` are read when each request starts, so a fresh function on every render is fine — it neither refetches nor is ignored.

Changing `fixedFilter` resets the page to `0`, the same way `setSearch` and `onSortChange`
already do. All three change the size of the result set, so keeping the old `$skip` would
request a range the new set no longer has — a filter applied while on page 5 would come back
empty. Comparison is by value, not by reference, so passing a fresh object literal on every
render (`fixedFilter={{ IsActive: true }}`) does not reset anything on its own. The reset
does not run on mount, so it never overrides `initialPage`.

If a response reports fewer rows than the current page needs, the page falls back to the
last page that exists — a result set can shrink without you asking (another user deleting
rows, a `refresh` landing after a change), and holding the old `$skip` would leave an empty
table next to a non-zero total. Reaching that state costs one extra request, only in that
case; the page only ever moves down, so it cannot loop.

Set `enabled: false` while the query depends on a value that has not arrived yet — a default
filter the server decides, the current user, a selected parent record. Without it, the first
render requests with the wrong conditions (often the heaviest query: no filter) and then again
once the value arrives. The first request goes out the moment `enabled` turns `true`, with the
conditions of that render; until then `loading` is `true`, so the table shows loading rather
than "no data". Turning it `false` mid-request cancels that request, and `refresh()` does nothing
while disabled.

```tsx
const season = useDefaultSeason();   // resolves asynchronously
const source = useODataSource('/api/orders', {
  fixedFilter: season ? { Season: season } : undefined,
  enabled: season !== undefined,
});
```

The three `initial*` options are read **on the first render only** (the same contract
`defaultOrderBy` has always had); use `setPage`/`setSearch` to move afterwards. Reach for
them when a list has to come back the way the user left it — going to a detail screen and
returning, or restoring from a URL:

```tsx
const source = useODataSource('/api/orders', {
  pageSize: 20,
  initialPage: restored.page,       // no mount effect, no discarded first request
  initialSearch: restored.search,
  initialSort: restored.sort,
});
```

Setting them up front rather than calling `setPage(...)` from a mount effect matters for
two reasons that are otherwise hard to work around: the effect version issues a request for
page 0 that is thrown away as soon as the second one lands, and `setSearch` resets the page
to 0 by design — so "restore the page, then set the search term" is not expressible from
outside the hook. Passing an empty `initialSort: []` means *no sort*, and does not fall
back to `defaultOrderBy`.

The hook returns:

| Field | Description |
|---|---|
| `data` / `totalCount` | Current page rows and the server's total (`@odata.count`). When the server pages its response (`@odata.nextLink`, e.g. a page size smaller than `pageSize`), the hook follows the link until the page is filled; a link outside the request's origin, or one that returns to a page already read, is reported through `error` instead of showing a short page |
| `loading` | A request is in flight, or none has answered yet (true from the first render until the first response settles, and while `enabled: false`) |
| `error` | The last failed request, or `null`: `{ message, status?, code?, details?, body? }`. **Pass it to the table** (`error={source.error}`) or render `error.message` yourself — a failed request otherwise leaves the grid silently empty. Branch on `status` (HTTP), `code` (the server's rejection code, OData `error.code`) and `details` (OData `error.details`); `body` is the parsed response (or its text). A failure with no response — a network error, or a `@odata.nextLink` the hook refused — has a `message` only |
| `page` / `setPage` | Zero-based page index |
| `pageSize` / `setPageSize` | Rows per page — starts at the `pageSize` option (20); `setPageSize` changes it and goes back to page 0. Passing the same `pageSize` option again on the next render keeps the size `setPageSize` set |
| `sortCriteria` / `onSortChange` | Bind `onSortChange` to the table's `sort-change` event |
| `search` / `setSearch` | Current search term and its setter (resets to page 0) |
| `refresh` | Re-run the current request |
| `fetchAll` | The whole result of the current conditions — the source's `fetchAll` (below), for exporting what the list shows |
| `source` | The source the hook binds (the same object every render) — hand it to a list skeleton that binds views itself: `<ListPage source={orders.source}>` (`@iyulab/enterprise/react`) or `bindSource(orders.source, element)`. `useArraySource` returns one too, over its own state |

#### Search semantics

`setSearch` takes **literal text, not an OData search expression**. Each whitespace-separated token is sent as a quoted `$search` phrase joined with `AND` — `red shirt` becomes `$search="red" AND "shirt"`, matching rows that contain both terms.

Terms are always quoted because OData 4.0 only allows letters in an unquoted `searchWord`, so `2026` or `ZT-E2E-A` would be rejected by servers that follow it (4.01 relaxed this, but [Microsoft.OData still lexes as 4.0](https://github.com/OData/odata.net/issues/2445)). Quoting keeps any term valid regardless of server version. Since a `$search` phrase cannot contain `"` and OData defines no escape for it, double quotes are stripped from the term.

The quoting/escaping logic above is also available standalone as `buildSearchExpression(term)`, for consumers that need the same `$search` encoding without the pagination hook (e.g. a typeahead/combobox that isn't a table). `parseOrderBy(orderBy)` (`'a asc, b desc'` → `SortCriteria[]`) is exported the same way, for consumers driving a sort UI that isn't `useODataSource` either. The `./odata` entry does not load React, so an app without React can use it (the hooks live on `./react`):

```ts
import { buildSearchExpression, parseOrderBy } from '@iyulab/flex-table/odata';

buildSearchExpression('red shirt'); // '"red" AND "shirt"'
buildSearchExpression('');          // undefined
parseOrderBy('name desc');          // [{ key: 'name', direction: 'desc' }]
```

`buildODataQuery(state)` is the step the hook runs on every request — table state in, OData query string out. Use it to drive server paging without React (a Lit table, a list that is not a table) with exactly the query the hook would send:

```ts
import { buildODataQuery } from '@iyulab/flex-table/odata';

buildODataQuery({
  page: 2, pageSize: 20,                          // 0-based page → $skip=40
  sortCriteria: [{ key: 'name', direction: 'desc' }], // else defaultOrderBy
  search: 'red shirt',                            // encoded by buildSearchExpression
  fixedFilter: { IsActive: true },                // odata-query filter object
});
// '?$filter=IsActive eq true&$orderby=name desc&$count=true&$top=20&$skip=40&$search=%22red%22%20AND%20%22shirt%22'
```

### OData Source without React

`useODataSource` is a thin adapter over a framework-neutral source, and that source is public: `createODataSource(url, options)` takes the same options and does everything the hook does — the request, `@odata.nextLink` following, page fallback, `fixedFilter` reset, `enabled`, cancellation and the structured `error`. Use it from a Lit element, another framework, or plain code.

```ts
import { createODataSource } from '@iyulab/flex-table/odata';

const orders = createODataSource<Order>('/api/orders', { pageSize: 20 });
const off = orders.subscribe(() => render(orders.getState())); // the first subscriber starts loading
orders.setSort([{ key: 'name', direction: 'asc' }]);           // also: setPage, setSearch, refresh
orders.update('/api/orders', { pageSize: 20, fixedFilter: { IsActive: true } }); // changed options
off();                                                          // the last unsubscribe cancels a request in flight
```

| Member | Description |
|---|---|
| `getState()` | `{ data, totalCount, loading, error, page, pageSize, sortCriteria, search }` — the same fields the hook returns. A new object only when something changed |
| `subscribe(listener)` | Called on every change; returns the unsubscribe function. Requests go out only while someone is subscribed |
| `setPage(page)` | Zero-based |
| `setPageSize(size)` | Rows per page; goes back to page 0 |
| `setSort(criteria)` / `setSearch(term)` | Change the sort or search and go back to page 0 |
| `refresh()` | Re-read with the same conditions (nothing while `enabled: false`) |
| `update(url, options)` | New options. Only a changed request re-reads; a changed `fixedFilter` value goes back to page 0; a changed `pageSize` value takes effect (page 0), the same value again keeps the size `setPageSize` set; `initial*` are read at creation only |
| `fetchAll(options?)` | `Promise<T[]>` — **the whole result of the current sort, search and fixed filter**: no `$top`/`$skip`, following `@odata.nextLink` to the end. For an export of what the list shows. Leaves the state alone and needs no subscriber. Options: `maxRows` (default `100000` — past it, it rejects with `RowLimitError` instead of cutting; when the server counts, on the first response), `signal`, `onProgress(loaded, total)`, `headers` (added to every page request of this call only — a purpose mark such as «this read is an export»; the table's own page reads do not carry it). A failed request rejects with `SourceRequestError` (`failure` is the `SourceError`) |

Changes made in the same tick become one request with the final conditions, so `setSearch` followed by `setPage` does not send the intermediate one.

For a Lit element, `ODataSourceController` ties a source to the element's lifecycle — it subscribes when the element connects, cancels when it disconnects, and re-renders it on every change. Give it a URL to create the source, or **a source you already have** (`new ODataSourceController(this, source)`) so several elements — a table, a pager — share one:

```ts
import { LitElement, html } from 'lit';
import { ODataSourceController } from '@iyulab/flex-table/odata';

class OrdersPage extends LitElement {
  private orders = new ODataSourceController<Order>(this, '/api/orders', { pageSize: 20 });

  render() {
    const { data, loading, error } = this.orders.state;
    return html`
      <flex-table data-mode="server" .data=${data} .loading=${loading} .error=${error}
        @sort-change=${(e: CustomEvent) => this.orders.source.setSort(e.detail.criteria)}></flex-table>`;
  }
}
```

### Array Source Hook (React)

`useArraySource(data, options)` runs search/sort/pagination over an in-memory array and
returns the **same shape** as `useODataSource` — `data`/`totalCount`/`loading`/`error`/
`page`/`setPage`/`sortCriteria`/`onSortChange`/`search`/`setSearch`/`refresh` — so the
same `<FlexTableReact dataMode="server" ...>` binding code works with either source.

Paging is clamped to the data you pass: if the array shrinks below the current page — the
in-memory equivalent of narrowing a filter, usually `rows.filter(...)` upstream — the hook
falls back to the last page that exists instead of rendering an empty table. It only ever
moves the page down, so an array that changes identity on every poll without changing length
leaves the current page alone.

Reach for this when the rows come from a client-side join a server query can't express —
e.g. a lookup table whose display name lives on a different endpoint than the row itself,
so search/sort has to run after the join, in memory:

```tsx
import { useArraySource } from '@iyulab/flex-table/react';

const joined = useMemo(
  () => seasonPrices.map(p => ({ ...p, productName: productsById[p.productId]?.name ?? '' })),
  [seasonPrices, productsById]
);

const source = useArraySource(joined, {
  pageSize: 20,
  columns, // pass the same ColumnDefinition[] used by <FlexTableReact> for value-aware sort
});
```

| Option | Default | Description |
|---|---|---|
| `pageSize` | `20` | Rows per page |
| `defaultOrderBy` | — | Initial sort (e.g. `'name asc'`), same syntax as `useODataSource` |
| `initialPage` / `initialSearch` / `initialSort` | `0` / `''` / — | Same names, same meanings, same first-render-only contract as `useODataSource` — the shared shape covers initial state too, so swapping sources needs no other change |
| `columns` | — | `ColumnDefinition[]` — sets each column's comparison by its `type`. A column without a declared type compares by its values' kind: numbers numerically, booleans as booleans, `Date` objects as dates, anything else as text. Declare `type` to compare date or number *strings* by value. |
| `searchFields` | all values | `(row) => value[]` — narrows or widens what free-text search matches; the default searches every property on the row, including client-joined ones. The match is the `@iyulab/components` search match, as in the column filter's «contains»: case and diacritics folded, Korean initials (`ㅂㅅ` finds `부산`) |

The returned fields mean the same thing as `useODataSource`'s, except `totalCount` is the
count after search (not a server-reported total), and `loading`/`error` are always
`false`/`null` — there's no request to fail. `refresh` is a no-op kept only so a
"refresh" button wired unconditionally against either hook doesn't need a branch.

Without React, `createArraySource(rows, options)` (`@iyulab/flex-table/array`) is the same source with the same
members as `createODataSource` — `getState()`, `subscribe()`, `setPage`, `setPageSize`, `setSort`, `setSearch`, `refresh` (no-op),
`fetchAll` (the whole searched and sorted result, same options and `RowLimitError`) — plus `update(rows, options)` when the rows change. `ArraySourceController` binds it to a Lit element (from rows, or an existing source):

```ts
import { LitElement } from 'lit';
import type { DataRow } from '@iyulab/flex-table';
import { ArraySourceController } from '@iyulab/flex-table/array';

class PricesPanel extends LitElement {
  private prices = new ArraySourceController<DataRow>(this, [], { pageSize: 20 });
  set rows(rows: DataRow[]) { this.prices.source.update(rows, { pageSize: 20 }); }
}
```

## Development

```bash
npm install
npm run dev      # Dev server with demo
npm test         # Run tests
npm run build    # Build library
npm run lint     # ESLint check
```

## License

MIT
