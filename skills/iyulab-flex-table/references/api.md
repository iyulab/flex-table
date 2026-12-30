# flex-table API reference

All names below are members of the `FlexTable` class (`<flex-table>`).

## Properties

| Property | Attribute | Type | Default | Notes |
|---|---|---|---|---|
| `columns` | — | `ColumnDefinition[]` | `[]` | Column definitions |
| `data` | — | `DataRow[]` | `[]` | Rows; mutated in place by the grid |
| `rowHeight` | `row-height` | `number` | `32` | Explicit value > `--ft-row-height` token > 32 |
| `showRowNumbers` | `show-row-numbers` | `boolean` | `false` | Sticky row-number column |
| `theme` | `theme` | `'light' \| 'dark' \| undefined` | auto | Auto follows `prefers-color-scheme` |
| `editable` | `editable` | `boolean` | `true` | `false` = read-only grid; Enter then fires `row-activate` |
| `clickToEdit` | `click-to-edit` | `boolean` | `false` | One plain click on a cell that takes edits opens its editor (a boolean cell flips), instead of a double click. That click does not send `row-activate`; Shift/Ctrl/⌘ clicks still select and a drag still marks a range |
| `enterMove` | `enter-move` | `'down' \| 'next' \| 'none'` | `'down'` | Where the selection goes after **Enter** commits a cell edit: the cell below (default), the next cell in reading order as Tab goes (onto the next row at the end of a row; the left side in a right-to-left page), or nowhere — the Excel setting "After pressing Enter, move selection". The last cell stays selected |
| `showFilters` | `show-filters` | `boolean` | `false` | Adds **Filter…** to each column menu |
| `layout` | `layout` | `'auto' \| 'table' \| 'cards'` | `'auto'` | `auto` draws cards where a grid does not suit: a screen narrower than `cardBreakpoint` (a phone), or a narrower place whose columns do not fit. A grid that fits stays a grid; a table with editable columns stays a grid. `table` · `cards` say the app has decided — under `auto` the table notes a fallback once in the console |
| `cardBreakpoint` | `card-breakpoint` | `number` | `600` | The width (px) below which `auto` considers cards |
| `renderCard` | — | `(row, index) => unknown` | — | Draws one row's card in place of the default (title + label/value list) — the shape `u-rich-table` and `u-data-view` take |
| `showContextMenu` | `show-context-menu` | `boolean` | `false` | Built-in cell context menu |
| `frozenRows` | `frozen-rows` | `number` | `0` | Rows kept visible at the top |
| `cursor` | `cursor` | `'cell' \| 'row'` | `'cell'` | `row` reads the grid as a list: the whole row is marked, Up/Down move it, Home/End go to the ends, PageUp/PageDown a screenful, Space ticks it and Shift+Up/Down tick the rows passed over (with `selectable`), Left/Right are left to the scroller. `cell-select` carries the row's `id` either way |
| `groupBy` | — | `RowGrouping \| null` | `null` | Rows in groups under header lines that stay at the top while their rows scroll: `{ key, label?, summary?, height? }` — `key` is a column key or `(row) => string`, `label`/`summary` take `{ key, rows }`. Groups keep the order `data` names them; sorting orders rows inside a group. Not drawn while grouped: `frozenRows`, row dragging |
| `maxRows` | `max-rows` | `number` | `0` | 0 = unlimited; blocks `addRow()` and paste expansion |
| `maxUndoSize` | `max-undo-size` | `number` | `100` | Undo stack size |
| `selectable` | `selectable` | `boolean \| (row) => boolean` | `false` | Row checkbox selection; a function of the row decides per row (rejected rows: disabled checkbox, skipped by select-all, Shift-range, Shift+Space) |
| `selectionMode` | `selection-mode` | `'single' \| 'multi'` | `'multi'` | |
| `dataMode` | `data-mode` | `'client' \| 'server'` | `'client'` | Server mode only emits sort/filter events |
| `footerData` | `footer-data` | `Record<string, string \| number \| TemplateResult> \| null` | `null` | Summary row keyed by column key — a number is written with the column `format` (a server total); an entry wins over the column's `aggregate` |
| `emptyMessage` | `empty-message` | `string` | `''` | Empty: locale `noData` · while `loading`: locale `loadingData` |
| `noMatchingMessage` | `no-matching-message` | `string` | `''` | All rows hidden by filters. Empty: locale `noMatchingData` |
| `loadingMessage` | `loading-message` | `string` | `''` | While `loading` with no rows. Empty: locale `loadingData` |
| `error` | — | `{ message: string } \| null` | `null` | Load failure shown as an alert instead of rows / empty state (a source's `error` as is) |
| `loading` | `loading` | `boolean` | `false` | Loading overlay + `aria-busy` |
| `importEnabled` | `import-enabled` | `boolean` | `false` | Drag-and-drop `.xlsx` / `.csv` import |
| `clearUndoOnDataChange` | `clear-undo-on-data-change` | `boolean` | `false` | Replacing `data` clears undo history |
| `clearSelectionOnDataChange` | `clear-selection-on-data-change` | `boolean` | `false` | Replacing `data` clears row selection (otherwise keyed rows stay selected across pages) |
| `rowKey` | `row-key` | `string \| (row) => unknown` | `'_id'` | Names a row; selection is kept by this id. A row without a key gets a session-local `#n` |
| `stylesheets` | — | `CSSStyleSheet[]` | `[]` | Adopted into the shadow root; styles `render` output |

Replacing `data` with the same array reference does not trigger the clear-on-change behaviors.

### Read-only

| Getter | Type |
|---|---|
| `visibleColumns` | `ColumnDefinition[]` (non-hidden) |
| `filteredRowCount` | `number` |
| `filterKeys` | `string[]` |
| `filters` | `FilterModels` — the model filters by column key; settable, quiet |
| `sortCriteria` | `SortCriteria[]` — `{ key, direction: 'asc' \| 'desc' }`. Settable too (no `sort-change`): a source's sort goes in as is |
| `activeCell` / `editingCell` | `CellPosition \| null` — `{ row, col }` |
| `canUndo` / `canRedo` | `boolean` |

## Column definition

`ColumnDefinition<T = DataRow>` fields:

| Field | Type | Notes |
|---|---|---|
| `key` | `string` | Property name in the row, or a dot path into a nested record (`'Customer.Name'`) — display, sort, filter, copy, edit, import and export all read it the same way; a property named by the whole key (`'@odata.etag'`) wins over the path (required) |
| `label` | `string` | Header text (required) |
| `type` | `ColumnType` | `'text' \| 'number' \| 'boolean' \| 'date' \| 'datetime' \| 'select'`; other strings act as text |
| `width` / `minWidth` | `number` | px; omitted `width` = the header and first rendered rows' content, measured once, up to 320 (widened if a web font arrives later); `minWidth` defaults to 40 |
| `grow` | `number` | share of the spare width, in proportion (like `flex-grow`); a column the user resizes stops growing; default 0 |
| `hidden` | `boolean` | |
| `sortable` | `boolean` | default `true` |
| `compare` | `(a, b) => number` | How two rows order when sorting by this column, ascending (the direction is applied for you) — for an order the values alone do not give. Client mode |
| `filterable` | `boolean` | default `true` — `false` leaves Filter out of the column menu and «Filter by this value» out of the cell menu (`setFilter()` still applies; a filter set that way can still be cleared). The name `u-rich-table` uses |
| `card` | `'title' \| 'hidden' \| 'always'` | The column's place in a card (`layout` cards): `title` heads it (the first visible column does otherwise), `hidden` leaves it out. A line whose value is empty (`null`, `undefined`, blank text) is left out — unless the column has a `render` or says `always` |
| `align` | `'start' \| 'center' \| 'end'` | Default from type: number → end, boolean → center, else start |
| `headerAlign` | `'start' \| 'center' \| 'end'` | Defaults to the cell alignment |
| `description` | `string` | What the column's values mean (the basis a label cannot carry). An info icon beside the header label opens it as a tooltip on hover, on a tap of the icon, and while the keyboard is on the header cell (Escape closes); it is also the header's `aria-description`. Not part of any export |
| `editable` | `boolean \| ((row, col) => boolean)` | Per-column, or per row with a function (a cell locked by its row's state); the global `editable` still applies. A non-editable cell opens no editor, takes no paste / fill / Delete / cut / replace, and is `aria-readonly` |
| `pinned` | `'left' \| 'right'` | |
| `options` | `string[] \| SelectOption[]` | For `select`; `SelectOption` = `{ label, value }` |
| `autocomplete` | `boolean \| 'strict'` | Suggest existing values; `'strict'` rejects others |
| `format` | `string \| (value, row, col) => string` | Display only. A number pattern reads like a spreadsheet: `;` sections (positive;negative;zero;text), literals (`'#,##0원'`), trailing `,` ÷1000, `%`, colors `[Red]` `[Green]` `[Blue]` `[Yellow]` as theme tones. Unsupported syntax (conditions, scientific, fractions) shows the value as is and warns once |
| `render` | `CellRenderer<T>` | `(value, row, col) => TemplateResult \| string` |
| `editor` | `CellEditor<T>` | `(value, row, col) => TemplateResult` with an `.ft-editor` element |
| `validator` | `CellValidator<T>` | `(value, row, col) => string \| null \| undefined`. Checks the cell editor's commit (with `autocomplete: 'strict'`); paste, fill, Delete, cut and replace write their block without it |
| `aggregate` | `'sum' \| 'avg' \| 'count' \| 'min' \| 'max' \| (values, rows) => unknown` | Footer summary of the shown rows (after filters), written with the column `format`; not computed in server mode (use `footerData`) |
| `conditionalRules` | `ConditionalRule<T>[]` | `{ when(value, row, col): boolean, style: CellStyle }` |
| `mergeRepeated` | `boolean \| (row, previousRow, col) => boolean` | Draw a run of repeated values as one merged cell; values, sort, filter and export are unchanged |
| `reveal` | `'always' \| 'hover'` | `'hover'`: content shows only while the row is hovered, focused or selected — for a row-actions column; stays focusable, always shown without hover, not printed |

`CellStyle` = `{ background?, color?, fontWeight?: 'bold' | 'normal', fontStyle?: 'italic' | 'normal' }`.

```ts
import { html } from 'lit';

table.columns = [
  { key: 'total', label: 'Total', type: 'number', format: '#,##0.00' },
  { key: 'status', label: 'Status',
    conditionalRules: [{ when: (v) => v === 'overdue', style: { color: '#dc2626', fontWeight: 'bold' } }] },
  { key: 'age', label: 'Age', type: 'number',
    validator: (v) => (Number(v) < 0 ? 'Must be positive' : null) },
  { key: 'color', label: 'Color',
    editor: (v) => html`<input class="ft-editor" type="color" .value=${String(v ?? '#000000')}>` },
];
```

Custom editors: clicking another cell auto-commits; handle `@keydown` / `@blur` in the template for
Enter/Escape and blur-to-commit behavior.

## Slots

| Slot | When |
|---|---|
| `empty` | Stands where the rows would be when there are none (the header stays) — an empty state with a way out. Without it the table writes `empty-message` / `no-matching-message`. Style the space with `::part(empty)` |

## Methods

### Rows

| Method | Returns | Notes |
|---|---|---|
| `addRow(row?, index?)` | `DataRow \| null` | `null` when `maxRows` reached |
| `deleteRows(indices?)` | `void` | Data indices; default = the checked rows when `selectable`, else the cell selection's rows |
| `updateRows(changes)` | `void` | `Array<{ row, key, value }>`, one undo step |
| `refreshData()` | `void` | Re-render after in-place mutation |

### Columns

| Method | Returns |
|---|---|
| `addColumn(def, index?)` | `ColumnDefinition` |
| `deleteColumn(key)` | `void` (also clears its filter, sort and width) |
| `moveColumn(key, newIndex)` | `void` (index clamped) |
| `hideColumn(key)` / `showColumn(key)` | `void` |
| `getHiddenColumns()` | `ColumnDefinition[]` |
| `getColumnWidth(key)` | `number \| undefined` (resized width) |
| `selectColumn(colIndex)` | `void` (range-selects the column) |

### Row selection

| Method | Notes |
|---|---|
| `selectAll()` / `deselectAll()` | `selectAll`: the rows in view (multi mode only) · `deselectAll`: every page |
| `selectWhere(predicate)` | `(row, dataIndex) => boolean` over the visible rows |
| `setSelection(ids)` | Replace with these row ids; the same set again fires nothing |
| `getFilteredRows()` | `DataRow[]` — the shown rows in view order (filters + sort); server mode: `data` |
| `getSelectedRows()` | `DataRow[]` — the selected rows `data` holds (as `u-rich-table`) · ids of every page: `selectedRowIds` |
| `getRowId(row)` · `selectedRowIds` | A row's id · the selected ids (all pages) |
| `moveCursorTo(id)` | Put the cursor on that row, scroll it into view, fire `cell-select`; `null` takes it away; `false` when the row is not in view |

### Filtering, undo, comments, import/export

| Method | Notes |
|---|---|
| `setFilter(key, filter)` / `removeFilter(key)` / `clearFilters()` | `filter`: a `FilterModel` (serializable — popover, `filters`, `$filter`) or a bare `predicate: (value, row) => boolean` (no model); filters combine with AND |
| `getViewState()` / `applyViewState(state)` | the view as JSON: `{ columns: [{ key, width?, hidden, pinned }], sort, filters }` in display order; apply is quiet, every part optional, unknown columns skipped with a warning |
| `undo()` / `redo()` / `clearUndoHistory()` | |
| `setComment(dataIndex, colKey, text)` | `null` or `''` removes; undoable |
| `getComment(dataIndex, colKey)` / `clearComments()` | |
| `importFromFile(file, { encoding? })` | `Promise<ImportReport \| null>`; throws `SheetFileError` (`problem`: `encrypted`, `old-format`, `unsupported`, `damaged`); a CSV that is not UTF-8 is read in the browser language's encoding or `encoding`; `.xlsx`, `.csv` (comma or semicolon), `.tsv`; headers match `label` or `importAliases`; fires `data-import` with the same report — `{ count, unmatchedHeaders, missingColumns, coercionFailures }`; a cell that is not its column's type keeps its text and is reported (an unread boolean is not `false`) |
| `exportToString(format, { selectionOnly? } \| { rows })` | `string \| Uint8Array`; format `'csv' \| 'tsv' \| 'json' \| 'xlsx'` (xlsx returns uncompressed bytes — synchronous). `rows`: export these rows with the visible columns |
| `exportToBlob(format, options?)` | `Promise<Blob>` typed with the format's MIME; xlsx is DEFLATE-compressed |
| `exportToFile(format, filename?, options?)` | `Promise<void>` — triggers a download (xlsx compressed); CSV/TSV start with a UTF-8 BOM unless `{ bom: false }`, and a text a spreadsheet would run (`=…`, `@…`, `+`/`-` before a non-number) gets an apostrophe unless `{ escapeFormulas: false }`; `importFromFile` takes it off |

Reading a file without a table (`@iyulab/flex-table/export`): `readSheetFile(file, { encoding? })` → `{ headers, rows }` of
texts, nothing matched; then `sheetToRows({ ...sheet, headers }, columns)` → `{ rows, report }`, with `headers` replaced by
the labels of the columns the person picked (`''` leaves one out).

A server-paged table holds one page. Export the list's whole result with
`table.exportToFile('xlsx', 'x.xlsx', { rows: await source.fetchAll() })` — never the table's own rows there.
Table-less: `exportDataBlob(rows, columns, format, { bom?, escapeFormulas? })` + `downloadBlob(blob, name)` from
`@iyulab/flex-table/export` (registers no element). Both options are off there and in `exportToString`/`exportToBlob`: turn
them on for a CSV a person opens.

A column's `exportValue(value, row)` is what export writes for it (default: the raw value — `format`/`render` do not
apply). In XLSX a `date`/`datetime` column's ISO strings become date cells, at the wall-clock time the table shows;
in CSV/TSV and a copied range they are wall-clock text (`YYYY-MM-DD` · `YYYY-MM-DD HH:mm:ss`), never the UTC string.

## Events

All are `CustomEvent`s with `bubbles: true, composed: true`. `row`/`index` are data indices.
Typed by `FlexTableEventMap` (exported): `table.addEventListener('sort-change', (e) => e.detail.criteria)` needs no
cast, and the React `on*` props carry the same types.

| Event | `detail` |
|---|---|
| `cell-select` | `{ row, col, id }` (or `null`) — focus moved (also when the keyboard arrives); `row`/`col` visible positions |
| `cell-edit-start` | `{ row, col, key, value }` |
| `cell-edit-commit` | `{ row, col, key, oldValue, newValue }` |
| `cell-edit-cancel` | `{ row, col }` — `row`: data index (`-1` once the row left `data`) |
| `validation-error` | `{ row, col, key, value, error }` |
| `row-add` | `{ row, index }` |
| `row-delete` | `{ indices, rows }` |
| `row-activate` | `{ row, id, via, index, col, key }` — a plain click on a cell (`via: 'click'`) or Enter on a non-editable cell (`'keyboard'`); not a Shift/Ctrl/Cmd click, a drag, or a control in the cell |
| `row-reorder` | `{ from, to }` |
| `batch-update` | `{ changes }` |
| `column-add` | `{ column, index }` |
| `column-delete` | `{ column, key, index }` |
| `column-reorder` | `{ key, oldIndex, newIndex }` |
| `column-resize` | `{ key, width, colIndex }` |
| `column-select` | `{ colIndex, key, rowCount }` |
| `column-visibility-change` | `{ key, hidden }` |
| `view-state-change` | `{ reason, state }` (`state` = `getViewState()`; reason: `column-order` `column-width` `column-visibility` `sort` `filter`) |
| `sort-change` | `{ criteria }` |
| `filter-change` | `{ keys, filteredCount, filters, unmodeled }` |
| `filter-error` | `{ error, row, filterKey }` |
| `selection-change` | `{ selectedIds, selectedIndices, selectedRows }` |
| `clipboard-copy` / `clipboard-cut` | `{ range, text }` (TSV) |
| `clipboard-paste` | `{ changes, addedRows }` |
| `clipboard-error` | `{ action: 'copy' \| 'paste', error }` — copy could not put the text on the clipboard (no `clipboard-copy`/`clipboard-cut` follows; a cut clears nothing), or paste could not read it |
| `fill-handle-apply` | `{ sourceRange, targetRange, cells }` |
| `find-replace` | `{ type: 'replace' \| 'replace-all', cells }` |
| `comment-change` | `{ dataIndex, id, colKey, text }` |
| `data-import` | `ImportReport` — `{ count, unmatchedHeaders, missingColumns, coercionFailures }` |
| `undo-state-change` | `{ canUndo, canRedo }` |
| `context-menu` | `{ x, y, row, col, key, value, rowData }` — cancelable; `preventDefault()` suppresses the built-in menu |
| `header-context-menu` | `{ key, label, x, y }` |

## Other exports

`exportData(rows, columns, format)`, `renderCell`, `effectiveAlign(col)`, `RowSelectionState`,
`UndoStack`, `flexTableLocale`, and the types `CellPosition`, `CellRange`, `SortCriteria`,
`SortDirection`, `ColumnFilter`, `FilterPredicate`, `FilterErrorCallback`, `ExportFormat`,
`UndoAction`, `FlexTableMessageKey`.
