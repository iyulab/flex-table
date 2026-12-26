---
name: iyulab-flex-table
description: Spreadsheet-grade data grid web component (`<flex-table>`, built with Lit) with virtual scrolling, inline cell editing, validation, range selection, clipboard, undo/redo, sorting, filtering, pinned columns, and CSV/TSV/JSON/XLSX export, plus a React wrapper and OData / in-memory data-source hooks. Use when working with @iyulab/flex-table — defining columns, editing cells, handling grid events, wiring server-side paging with useODataSource or useArraySource, or styling the grid.
license: MIT
metadata:
  author: iyulab
---

# @iyulab/flex-table

A schema-agnostic data grid custom element (`<flex-table>`) for large datasets and cell-level editing.
Rows are plain objects (`DataRow = Record<string, unknown>`); columns describe how to show and edit them.

## Install

```bash
npm install @iyulab/flex-table @iyulab/components
# React wrapper and hooks (optional peers)
npm install @lit/react react
```

`@iyulab/components` is a peer dependency (locale, formatting, design tokens).

## Entry points

| Import | Contents |
|---|---|
| `@iyulab/flex-table` | Registers `<flex-table>`; exports `FlexTable`, types, `exportData`, `renderCell`, `flexTableLocale`, `RowSelectionState`, `UndoStack`, `effectiveAlign` |
| `@iyulab/flex-table/react` | `FlexTableReact`, `useODataSource`, `useArraySource` |
| `@iyulab/flex-table/odata` | No React: `createODataSource` (the source `useODataSource` adapts), `ODataSourceController` (Lit), `buildODataQuery`, `buildSearchExpression`, `parseOrderBy` |
| `@iyulab/flex-table/array` | No React: `createArraySource` (same members as `createODataSource`, plus `update(rows)`), `ArraySourceController` (Lit), `computeArrayView` |
| `@iyulab/flex-table/export` | No table, no element: `exportData`, `exportDataBlob`, `downloadBlob` |

## Quick start

```html
<flex-table id="table" style="height: 400px" show-row-numbers></flex-table>

<script type="module">
  import '@iyulab/flex-table';

  const table = document.getElementById('table');
  table.columns = [
    { key: 'name', label: 'Name', type: 'text', width: 200 },
    { key: 'age', label: 'Age', type: 'number', width: 100 },
    { key: 'active', label: 'Active', type: 'boolean', width: 80 },
  ];
  table.data = [
    { name: 'Alice', age: 30, active: true },
    { name: 'Bob', age: 25, active: false },
  ];
  table.addEventListener('cell-edit-commit', (e) => console.log(e.detail));
</script>
```

## Key concepts

**Give it a height.** The host is its own scroll container and virtualizes against its own height.
Without a height (or a constrained flex parent with `min-height: 0`), every row is rendered.

**Columns.** Each `ColumnDefinition` needs `key` and `label`. `type` picks the built-in
renderer/editor (`text`, `number`, `boolean`, `date`, `datetime`, `select`; unknown strings behave
as `text`). See `references/api.md` for every field.

- `format` changes only the displayed text (`'#,##0.00'`, `'0.00%'`, `'yyyy-MM-dd'`, or a function); sorting, filtering, editing and export keep the raw value.
- `render` replaces the cell content (`(value, row, col) => TemplateResult | string`) and wins over `format`.
- `editor` returns a Lit template containing an element with class `ft-editor`; its `.value` is committed.
- `validator` returns `null` when valid, or an error message (the edit is rejected and `validation-error` fires).
- `number` cells, the number filter and paste read numbers in the active `Locale` (`1,5` is 1.5 on a comma-decimal page); an edit that is not a number is rejected with `validation-error`.
- `date` cells edit with `u-date-picker` (a `YYYY-MM-DD` text box in every browser language plus a calendar) (also `20261002`, `2026/10/2`, `10-02`); pasted dates are normalized to ISO. `datetime` cells edit as `YYYY-MM-DD HH:mm` (local) and store `YYYY-MM-DDTHH:mm`.
- `conditionalRules` applies `{ when, style }` rules in order; later matches override earlier ones.
- `pinned: 'left' | 'right'` freezes a column during horizontal scroll.

**Data is mutated in place.** Assigning a new array re-renders; changing a row object does not.
Use `updateRows([{ row, key, value }])` for programmatic edits (undoable, fires `batch-update`) or
`refreshData()` after an external in-place mutation.

**Editing and read-only.** `editable` defaults to `true`. For a read-only grid set
`table.editable = false` (a property, since a boolean attribute cannot express `false`) — Enter on a non-editable cell then fires
`row-activate`, the grid's "open this row" contract; a plain click on a cell fires it too (`via: 'click'`).
Open a row's detail on `row-activate`, never on `cell-select` — that one is focus and fires when Tab arrives on the grid.
A cell that locks with its row (a shipped order's quantity) takes `editable: (row) => …` on its column — not a
`validator` that rejects the value: the validator only answers after the editor opened.

**Row selection is kept by row id.** Enable with `selectable` (`selection-mode="single|multi"`).
The id is the row's `row-key` field (`_id` by default, as in `u-rich-table`) or a `rowKey` function, so
checkmarks follow their rows through sort, filter, insert and delete, and keyed rows stay selected
across server pages (`selectedIds`). A row without a key is named by its object and leaves the selection
when `data` drops it. `clear-selection-on-data-change` starts a new selection on every `data`.
`selectWhere(predicate)` selects rows by content; `setSelection(ids)` sets it from host state.

**Client vs server mode.** `data-mode="client"` (default) sorts and filters locally.
`data-mode="server"` only emits `sort-change` / `filter-change`; you supply already-processed rows.

**Filtering.** Programmatic `setFilter(key, model | (value, row) => boolean)` — a `FilterModel` is serializable (`table.filters`, `filter-change.detail.filters`, OData `$filter`), a bare predicate is not; `show-filters` adds a
**Filter…** entry to each column's header menu (text, number range, boolean, date/datetime range).
Both share one filter state.

**Saved view.** `table.getViewState()` is the user's view as JSON (column order, width, hidden, pinned, sort, filters); store it where you like and give it back with `applyViewState(state)` (quiet, every part optional). `view-state-change` fires on each user act with the whole state — save from it.

**Undo/redo** covers edits, row and column operations, paste and comments (`max-undo-size`, default 100).

## React

```tsx
import { useRef } from 'react';
import { FlexTableReact, type FlexTable, type ColumnDefinition } from '@iyulab/flex-table/react';

interface Order { id: string; total: number; currency: string }

const columns: ColumnDefinition<Order>[] = [
  { key: 'id', label: 'ID' },
  { key: 'total', label: 'Total', render: (_v, row) => `${row.total} ${row.currency}` },
];

function Orders({ orders }: { orders: Order[] }) {
  const ref = useRef<FlexTable>(null);
  return (
    <FlexTableReact<Order>
      ref={ref}
      data={orders}
      columns={columns}
      selectable
      onCellEditCommit={(e) => console.log(e.detail)}
    />
  );
}
```

Server paging from OData or an in-memory array uses the same binding — see `references/react.md`.

## Common pitfalls

- No height → no virtualization.
- `--ft-row-height` must be a `px` value; `rowHeight` / `row-height` win over it.
- Styles for elements returned by `render` must be passed through the `stylesheets` property
  (constructable `CSSStyleSheet[]`); document CSS does not cross the shadow boundary.
- On a phone (or a narrow place the columns do not fit) `layout="auto"` draws rows as cards and notes it once in the
  console. Decide: `layout="cards"` with column `card` roles (`title` · `hidden` · `always`) or `renderCard`, or `layout="table"`.
  A table with editable columns stays a grid.
- Always show `error` from `useODataSource` — pass it to the table (`error={source.error}`); a failed request otherwise leaves the grid empty. Branch on `error.status` / `error.code` rather than parsing the message.

## References

- [references/api.md](references/api.md) — properties, column definition, methods, events
- [references/react.md](references/react.md) — `FlexTableReact`, `useODataSource`, `useArraySource`, pure OData/array helpers
- [references/styling.md](references/styling.md) — CSS custom properties, density, keyboard shortcuts, localization

## Machine-readable reference

The element surface is also published as a Custom Elements Manifest: the file named by the `customElements` field of this package's `package.json` (`dist/custom-elements.json`). It lists every element's attributes, properties, events (with the type of their `detail`), slots, CSS parts and CSS custom properties, generated from the source at build time. Read it instead of parsing the source when you need the exact surface of an element.
