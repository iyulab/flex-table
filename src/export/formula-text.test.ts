import { describe, it, expect } from 'vitest';
import { exportData } from './index.js';
import { escapeFormula, unescapeFormula } from './formula-text.js';
import { readDelimited } from './delimited-reader.js';
import type { ColumnDefinition } from '../models/types.js';

/** A CSV cell that opens with `=`, `+`, `-` or `@` runs in a spreadsheet; the export can write it as a text. */
describe('formula-like text', () => {
  it.each(['=1+1', '=HYPERLINK("http://x","y")', '@SUM(A1)', '+1+cmd', '-2+3', '--5', '-abc', '\t=1', '\r=1', '＝1+1', '＠x', '=', '-1\n=2'])(
    '%j gets an apostrophe', (text) => { expect(escapeFormula(text)).toBe(`'${text}`); });

  it.each(['', '-', '+', '-5', '+82', '-1,200.50', '-.5', '12%', '-3%', '-1e-7', 'a=b', ' =1', "'quoted'", "it's", '3-4'])(
    '%j stays', (text) => { expect(escapeFormula(text)).toBe(text); expect(unescapeFormula(text)).toBe(text); });

  it.each(['=1', "'=1", "''=1", '-abc', "'-", "'", "'-5"])('%j comes back as it was', (text) => {
    expect(unescapeFormula(escapeFormula(text))).toBe(text);
  });

  const columns: ColumnDefinition[] = [{ key: 'note', label: '=Note' }, { key: 'n', label: 'N', type: 'number' }];
  const rows = [{ note: '=A1,"x"', n: -5 }, { note: "'=kept", n: 1e-7 }, { note: 'plain', n: -1e21 }];

  it('CSV and TSV mark texts and headers when asked, not numbers — NEGATIVE not by default', () => {
    expect((exportData(rows, columns, 'csv', { escapeFormulas: true }) as string).split('\n')).toEqual(
      ["'=Note,N", `"'=A1,""x""",-5`, "''=kept,1e-7", 'plain,-1e+21']);
    expect(exportData(rows, columns, 'tsv', { escapeFormulas: true })).toContain("'=Note\tN");
    expect((exportData(rows, columns, 'csv') as string).startsWith('=Note,N')).toBe(true);
    expect(exportData(rows, columns, 'json', { escapeFormulas: true })).toBe(exportData(rows, columns, 'json'));
  });

  it('reading the file back gives the texts that went out', () => {
    const sheet = readDelimited(exportData(rows, columns, 'csv', { escapeFormulas: true }) as string, 'csv');
    expect(sheet.headers).toEqual(['=Note', 'N']);
    expect(sheet.rows.map(r => r[0])).toEqual(rows.map(r => r.note));
  });
});
