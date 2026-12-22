/**
 * Minimal XLSX writer — no external dependencies.
 * Generates OOXML (.xlsx) files — ZIP STORE (sync) or DEFLATE (async, platform CompressionStream).
 * Supports string, number, boolean, and date cell types.
 */

import type { ColumnDefinition, DataRow } from '../models/types.js';
import { exportCellValue, exportDate, excelSerial } from './values.js';
import { isDateFormat } from '../renderers/format.js';

// ---------------------------------------------------------------------------
// CRC32
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c;
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// ---------------------------------------------------------------------------
// ZIP builder — STORE(동기) · DEFLATE(비동기, 플랫폼 CompressionStream)
// ---------------------------------------------------------------------------

const ENC = new TextEncoder();

export interface ZipFile { name: string; data: Uint8Array }

/** 압축 방식이 정해진 항목 — `body` 는 실제로 쓰이는 바이트(STORE 면 원본, DEFLATE 면 압축본). */
interface ZipEntry { name: string; data: Uint8Array; body: Uint8Array; method: 0 | 8 }

/** @internal 테스트가 실물에 가까운 통합 문서(스타일·1904 날짜 체계)를 조립하는 데 쓴다. */
export function buildZip(files: ZipFile[]): Uint8Array<ArrayBuffer> {
  return assembleZip(files.map(f => ({ ...f, body: f.data, method: 0 })));
}

/**
 * DEFLATE 로 압축한 ZIP. 항목마다 압축본이 원본보다 작을 때만 DEFLATE 를 쓰고, 아니면 STORE 로 둔다.
 * 압축은 플랫폼 `CompressionStream('deflate-raw')` 라 비동기다 — 읽기 쪽이 이미 `DecompressionStream` 을 쓴다.
 */
export async function buildZipDeflated(files: ZipFile[]): Promise<Uint8Array<ArrayBuffer>> {
  const entries: ZipEntry[] = [];
  for (const f of files) {
    const packed = await deflateRaw(f.data);
    entries.push(packed.length < f.data.length
      ? { ...f, body: packed, method: 8 }
      : { ...f, body: f.data, method: 0 });
  }
  return assembleZip(entries);
}

async function deflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream('deflate-raw');
  const writer = cs.writable.getWriter();
  const reader = cs.readable.getReader();
  void writer.write(data as Uint8Array<ArrayBuffer>);
  void writer.close();
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  return concat(chunks);
}

function assembleZip(entries: ZipEntry[]): Uint8Array<ArrayBuffer> {
  const parts: Uint8Array[] = [];
  const centralDir: Uint8Array[] = [];
  let offset = 0;

  for (const f of entries) {
    const nameBytes = ENC.encode(f.name);
    const crc = crc32(f.data);
    const size = f.data.length;
    const packedSize = f.body.length;
    const version = f.method === 8 ? 20 : 10;
    const dosTime = 0x0000; // 00:00:00
    const dosDate = 0x0021; // 1980-01-01

    // Local File Header
    const local = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(local);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, version, true);    // version needed
    lv.setUint16(6, 0, true);          // flags
    lv.setUint16(8, f.method, true);   // compression: 0 STORE · 8 DEFLATE
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, packedSize, true); // compressed size
    lv.setUint32(22, size, true);       // uncompressed size
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);         // extra length
    new Uint8Array(local, 30).set(nameBytes);
    parts.push(new Uint8Array(local));
    parts.push(f.body);

    // Central Directory Header
    const cd = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(cd);
    cv.setUint32(0, 0x02014b50, true); // signature
    cv.setUint16(4, 20, true);         // version made by
    cv.setUint16(6, version, true);    // version needed
    cv.setUint16(8, 0, true);
    cv.setUint16(10, f.method, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, packedSize, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);         // extra
    cv.setUint16(32, 0, true);         // comment
    cv.setUint16(34, 0, true);         // disk start
    cv.setUint16(36, 0, true);         // internal attr
    cv.setUint32(38, 0, true);         // external attr
    cv.setUint32(42, offset, true);    // local header offset
    new Uint8Array(cd, 46).set(nameBytes);
    centralDir.push(new Uint8Array(cd));

    offset += 30 + nameBytes.length + packedSize;
  }

  const cdData = concat(centralDir);
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true); // EOCD signature
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdData.length, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return concat([...parts, cdData, new Uint8Array(eocd)]);
}

function concat(arrays: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const total = arrays.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let i = 0;
  for (const a of arrays) { out.set(a, i); i += a.length; }
  return out;
}

// ---------------------------------------------------------------------------
// XLSX XML generators
// ---------------------------------------------------------------------------

function xmlEscape(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Convert 0-based column index to spreadsheet letter (0→A, 25→Z, 26→AA) */
function colLetter(n: number): string {
  let s = '';
  n++;
  while (n > 0) {
    s = String.fromCharCode(64 + (n % 26 || 26)) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function cellRef(row: number, col: number): string {
  return colLetter(col) + (row + 1);
}

/** Excel date: days since 1900-01-00 (with Lotus 1-2-3 bug: 1900 is treated as leap year) */

const CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

const RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

const WORKBOOK = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets>
</workbook>`;

const WORKBOOK_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

/** The workbook's cell formats: the fixed ones, then one per distinct column `format` code. */
interface StyleTable {
  xml: string;
  /** Column index → `s` attribute for its numeric/date cells (absent = the fixed date or General). */
  byColumn: Map<number, number>;
  /** `s` attribute for text with a line break — wrapped, so the break shows instead of running the lines together. */
  wrap: number;
}

// 고정 스타일: 0 General · 1 날짜 · 2 머리글 굵게 · 3 날짜-시각. 열 서식은 4 부터.
const STYLE_DATE = 1;
const STYLE_HEADER = 2;
const STYLE_DATETIME = 3;
const FIXED_FORMATS = [
  { id: 164, code: 'yyyy-mm-dd' },
  { id: 165, code: 'yyyy-mm-dd hh:mm:ss' },
];

/**
 * The column's display `format` as a spreadsheet format code — number patterns are already one (the table reads them
 * the way a spreadsheet does), date patterns use the table's tokens (`MM` month · `HH` 24-hour) and are translated.
 * A function format has no code.
 */
function spreadsheetCode(col: ColumnDefinition): string | null {
  if (typeof col.format !== 'string' || col.format === '') return null;
  if (!isDateFormat(col.format)) return col.format;
  // 표의 날짜 토큰 → 스프레드시트: 달은 문맥으로 갈리는 `mm`, 24시는 AM/PM 없는 `hh`.
  return col.format.replace(/MM/g, 'mm').replace(/HH/g, 'hh');
}

function buildStyles(columns: ColumnDefinition[]): StyleTable {
  const formats = [...FIXED_FORMATS];
  const xfs = [
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>',
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>',
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>',
  ];
  const byCode = new Map<string, number>();
  const byColumn = new Map<number, number>();
  columns.forEach((col, ci) => {
    const code = spreadsheetCode(col);
    if (code === null) return;
    let xf = byCode.get(code);
    if (xf === undefined) {
      const id = 164 + formats.length;
      formats.push({ id, code });
      xf = xfs.length;
      // html-sink: xml attr — numFmtId is generated from a counter
      xfs.push(`<xf numFmtId="${id}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>`);
      byCode.set(code, xf);
    }
    byColumn.set(ci, xf);
  });
  // 줄바꿈이 든 글은 «줄 바꿈» 서식이어야 Excel 이 두 줄로 보인다(없으면 줄이 붙어 보인다). 열 서식 뒤에 둔다.
  const wrap = xfs.length;
  xfs.push('<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>');
  // html-sink: xml attr — formatCode is attribute-escaped (xmlEscape covers the quote) and ids are generated
  const numFmts = formats.map(f => `<numFmt numFmtId="${f.id}" formatCode="${xmlEscape(f.code)}"/>`).join('');
  // html-sink: xml attr — the counts are generated
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="${formats.length}">${numFmts}</numFmts>
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><sz val="11"/><b/><name val="Calibri"/></font>
  </fonts>
  <fills count="2">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>
</styleSheet>`;
  return { xml, byColumn, wrap };
}

function buildWorksheet(data: DataRow[], columns: ColumnDefinition[], styles: StyleTable): string {
  const rows: string[] = [];

  // html-sink: xml attr — worksheet XML, not HTML; `ref` is a generated A1 reference and `attrs` is a fixed literal, never user text
  const cell = (ref: string, attrs: string, inner: string) => `<c r="${ref}"${attrs}>${inner}</c>`;

  // Header row (style 2 = bold)
  const headerCells = columns.map((col, ci) => {
    const ref = cellRef(0, ci);
    return cell(ref, ` t="str" s="${STYLE_HEADER}"`, `<v>${xmlEscape(col.label)}</v>`);
  });
  rows.push(`<row r="1">${headerCells.join('')}</row>`);

  // Data rows
  data.forEach((row, ri) => {
    const cells = columns.map((col, ci) => {
      const ref = cellRef(ri + 1, ci);
      const value = exportCellValue(row, col);

      // 값이 없으면 셀을 쓰지 않는다 — 빈 글자 셀은 Excel 에서 «비어 있지 않음»(ISBLANK 거짓 · COUNTA 가 셈)이다.
      if (value == null || value === '') return '';

      const type = col.type ?? 'text';

      // 열 서식이 있으면 그 셀 스타일 — 파일도 표와 같은 글자를 보인다.
      const styled = styles.byColumn.get(ci);
      const s = (fallback?: number) => {
        const id = styled ?? fallback;
        return id === undefined ? '' : ` s="${id}"`;
      };

      if (type === 'number' && typeof value === 'number') {
        return cell(ref, s(), `<v>${value}</v>`);
      }

      // 날짜 열의 ISO 문자열도 날짜 셀이다(표가 그것을 날짜로 보이듯) · `exportValue` 가 돌려준 `Date` 도.
      const date = exportDate(value, col);
      if (date) {
        const serial = excelSerial(date).toFixed(6);
        return cell(ref, s(col.type === 'datetime' ? STYLE_DATETIME : STYLE_DATE), `<v>${serial}</v>`);
      }

      if (type === 'boolean') {
        return cell(ref, ' t="b"', `<v>${value ? 1 : 0}</v>`);
      }

      // Default: string — 줄바꿈이 있으면 줄 바꿈 서식으로.
      const text = String(value);
      // html-sink: xml attr — the style id is generated
      return cell(ref, /[\r\n]/.test(text) ? ` t="str" s="${styles.wrap}"` : ' t="str"', `<v>${xmlEscape(text)}</v>`);
    });
    // html-sink: xml attr — the row number is generated from the loop index
    rows.push(`<row r="${ri + 2}">${cells.join('')}</row>`);
  });

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${rows.join('')}</sheetData>
</worksheet>`;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Build an XLSX file as a Uint8Array.
 */
export function buildXlsx(data: DataRow[], columns: ColumnDefinition[]): Uint8Array<ArrayBuffer> {
  return buildZip(xlsxParts(data, columns));
}

/** Build a DEFLATE-compressed XLSX file — the same workbook as `buildXlsx`, a fraction of the size. */
export function buildXlsxDeflated(data: DataRow[], columns: ColumnDefinition[]): Promise<Uint8Array<ArrayBuffer>> {
  return buildZipDeflated(xlsxParts(data, columns));
}

function xlsxParts(data: DataRow[], columns: ColumnDefinition[]): ZipFile[] {
  const styles = buildStyles(columns);
  const sheet = buildWorksheet(data, columns, styles);
  return [
    { name: '[Content_Types].xml', data: ENC.encode(CONTENT_TYPES) },
    { name: '_rels/.rels', data: ENC.encode(RELS) },
    { name: 'xl/workbook.xml', data: ENC.encode(WORKBOOK) },
    { name: 'xl/_rels/workbook.xml.rels', data: ENC.encode(WORKBOOK_RELS) },
    { name: 'xl/worksheets/sheet1.xml', data: ENC.encode(sheet) },
    { name: 'xl/styles.xml', data: ENC.encode(styles.xml) },
  ];
}
