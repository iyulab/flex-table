import { readXlsx, type ImportedSheet } from './xlsx-reader.js';
import { readDelimited } from './delimited-reader.js';

/**
 * Why a file could not be read:
 * - `encrypted` — a workbook with a password to open it
 * - `old-format` — the binary workbook of Excel 97–2003 (`.xls`), or another old Office file
 * - `unsupported` — not a spreadsheet: neither a workbook nor text
 * - `damaged` — it looks like a workbook, but it cannot be read as one
 */
export type SheetFileProblem = 'encrypted' | 'old-format' | 'unsupported' | 'damaged';

/** What {@link readSheetFile} throws. `problem` is for the page to choose its own words by; the message is for a developer. */
export class SheetFileError extends Error {
  readonly problem: SheetFileProblem;
  constructor(problem: SheetFileProblem, message: string, options?: ErrorOptions) {
    super(`[@iyulab/flex-table] ${message}`, options);
    this.name = 'SheetFileError';
    this.problem = problem;
  }
}

export interface ReadSheetOptions {
  /**
   * The encoding of a CSV or TSV that is not UTF-8 (a `TextDecoder` label such as `'euc-kr'`). By default it is the one
   * a spreadsheet program writes for the language of the browser.
   */
  encoding?: string;
}

const starts = (b: Uint8Array, ...head: number[]) => head.every((v, i) => b[i] === v);

/** The name of a stream of an OLE container is UTF-16 — an encrypted workbook is such a container with this stream in it. */
const ENCRYPTED = Array.from('EncryptedPackage', c => c.charCodeAt(0));
function hasEncryptedPackage(b: Uint8Array): boolean {
  for (let i = 0; i + ENCRYPTED.length * 2 <= b.length; i += 2) {
    if (b[i] === ENCRYPTED[0] && ENCRYPTED.every((c, k) => b[i + k * 2] === c && b[i + k * 2 + 1] === 0)) return true;
  }
  return false;
}

/** The encoding a spreadsheet program on this language's system writes a plain «CSV» in. */
export function legacyEncoding(language: string): string {
  const l = language.toLowerCase();
  if (l.startsWith('ko')) return 'euc-kr';
  if (l.startsWith('ja')) return 'shift_jis';
  if (/^zh-(tw|hk|mo|hant)/.test(l)) return 'big5';
  if (l.startsWith('zh')) return 'gb18030';
  return 'windows-1252';
}

/** The text of a file: by its byte-order mark, else UTF-8, else — when the bytes are not UTF-8 — `encoding`. */
export function decodeText(bytes: Uint8Array, encoding?: string): string {
  if (starts(bytes, 0xff, 0xfe)) return new TextDecoder('utf-16le').decode(bytes);
  if (starts(bytes, 0xfe, 0xff)) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder(encoding ?? legacyEncoding(globalThis.navigator?.language ?? '')).decode(bytes);
  }
}

/**
 * Reads an `.xlsx`, `.csv` or `.tsv` file as it is: the first row as headers, the others as texts. Nothing is matched to a
 * column and nothing goes into a table, so a page can let a person say which column is which first, and then pass the
 * sheet to `sheetToRows`. A workbook is told by its bytes, not by its name; the first worksheet is read.
 *
 * @throws {SheetFileError} when the file cannot be read — `problem` says why.
 */
export async function readSheetFile(file: Blob & { name?: string }, options: ReadSheetOptions = {}): Promise<ImportedSheet> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (starts(bytes, 0x50, 0x4b, 0x03, 0x04)) {
    try {
      return await readXlsx(buffer);
    } catch (cause) {
      throw new SheetFileError('damaged', 'readSheetFile: the workbook cannot be read — save it again as .xlsx.', { cause });
    }
  }
  if (starts(bytes, 0xd0, 0xcf, 0x11, 0xe0)) {
    throw hasEncryptedPackage(bytes)
      ? new SheetFileError('encrypted', 'readSheetFile: the workbook has a password — remove it and save the file again.')
      : new SheetFileError('old-format', 'readSheetFile: an old binary Office file — save it as .xlsx.');
  }
  const wide = starts(bytes, 0xff, 0xfe) || starts(bytes, 0xfe, 0xff);
  if (!wide && bytes.subarray(0, 4096).includes(0)) {
    throw new SheetFileError('unsupported', 'readSheetFile: not a spreadsheet — use .xlsx, .csv or .tsv.');
  }
  const text = decodeText(bytes, options.encoding);
  // Tabs are also a separator a «csv» may use — a spreadsheet's UTF-16 «Unicode text» does.
  return readDelimited(text, /\.(tsv|tab)$/i.test(file.name ?? '') ? 'tsv' : 'csv');
}
