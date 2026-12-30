import { describe, it, expect } from 'vitest';
import { readSheetFile, decodeText, legacyEncoding, SheetFileError } from './read-file.js';
import { buildImport } from './import.js';
import { buildXlsx } from './xlsx-writer.js';
import type { ColumnDefinition } from '../models/types.js';

const cols: ColumnDefinition[] = [
  { key: 'dept', label: 'Department', type: 'text' },
  { key: 'pages', label: 'Pages', type: 'number' },
];
const file = (parts: BlobPart[], name: string) => new File(parts, name);
const problem = (f: File) => readSheetFile(f).then(() => 'read', (e: unknown) => (e as SheetFileError).problem);
/** «부서,쪽» 과 한 줄 — cp949 로 저장한 CSV */
const KOREAN = new Uint8Array([0xba, 0xce, 0xbc, 0xad, 0x2c, 0xc2, 0xca, 0x0a, 0xc0, 0xce, 0xbb, 0xe7, 0x2c, 0x31, 0x32]);

describe('readSheetFile', () => {
  it('returns headers and texts without matching any column', async () => {
    const sheet = await readSheetFile(file(['Dept;Pg;Remarks\nHR;12;x\n'], 'list.csv'));
    expect(sheet).toEqual({ headers: ['Dept', 'Pg', 'Remarks'], rows: [['HR', '12', 'x']] });
  });

  it('tells a workbook by its bytes, whatever its name', async () => {
    const bytes = buildXlsx([{ dept: 'Legal', pages: 3 }], cols) as Uint8Array<ArrayBuffer>;
    const sheet = await readSheetFile(file([bytes], 'list.csv'));
    expect(sheet.headers).toEqual(['Department', 'Pages']);
    expect(sheet.rows).toEqual([['Legal', '3']]);
  });

  it('goes into rows once the headers are the labels of columns', async () => {
    const sheet = await readSheetFile(file(['Dept,Pg\nHR,12\nLegal,many\n'], 'list.csv'));
    const { rows, report } = buildImport({ ...sheet, headers: ['Department', 'Pages'] }, cols);
    expect(rows[0]).toEqual({ dept: 'HR', pages: 12 });
    expect(report.coercionFailures).toEqual([{ row: 1, key: 'pages', raw: 'many' }]);
  });

  it('reads a CSV that is not UTF-8 in the encoding given', async () => {
    const sheet = await readSheetFile(file([KOREAN], 'list.csv'), { encoding: 'euc-kr' });
    expect(sheet).toEqual({ headers: ['부서', '쪽'], rows: [['인사', '12']] });
  });

  it('says why a file cannot be read', async () => {
    const ole = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
    const name = Array.from('EncryptedPackage', c => [c.charCodeAt(0), 0]).flat();
    expect(await problem(file([new Uint8Array([...ole, ...new Array(24).fill(0), ...name])], 'a.xlsx'))).toBe('encrypted');
    expect(await problem(file([new Uint8Array([...ole, ...new Array(64).fill(0)])], 'a.xls'))).toBe('old-format');
    expect(await problem(file([new Uint8Array([0x50, 0x4b, 3, 4, 1, 2, 3])], 'a.xlsx'))).toBe('damaged');
    expect(await problem(file([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 1])], 'a.png'))).toBe('unsupported');
    expect(await problem(file([''], 'empty.csv'))).toBe('read');
  });
});

describe('decodeText', () => {
  it('keeps UTF-8 as UTF-8 even when another encoding is given', () => {
    expect(decodeText(new TextEncoder().encode('부서'), 'euc-kr')).toBe('부서');
  });

  it('reads UTF-16 by its byte-order mark', () => {
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0x41, 0x00, 0x80, 0xbd]))).toBe('A부');
  });

  it('picks the encoding of the language', () => {
    expect(['ko-KR', 'ja', 'zh-TW', 'zh-CN', 'de'].map(legacyEncoding)).toEqual(['euc-kr', 'shift_jis', 'big5', 'gb18030', 'windows-1252']);
  });
});
