/**
 * A text a spreadsheet runs instead of showing: it opens with `=`, `@`, a tab or a carriage return, or with `+` or `-`
 * and is not a number. The full-width forms (`＝＋－＠`) count too, since a spreadsheet may read them as the plain ones.
 * `-5`, `+82`, `-1,200.5%` and a lone `-` are values and stay as they are.
 */
const FORMULA = /^(?:[=@＝＠\t\r]|[+\-＋－](?=[^]))/;
const SIGNED_NUMBER = /^[+\-＋－][\d,]*\.?\d+(?:[eE][+-]?\d+)?%?$/;

function runsAsFormula(text: string): boolean {
  return FORMULA.test(text) && !SIGNED_NUMBER.test(text);
}

/** An apostrophe and then such a text: what `escapeFormula` writes. */
const isEscaped = (text: string) => text.startsWith("'") && runsAsFormula(text.replace(/^'+/, ''));

/**
 * Put an apostrophe before a text a spreadsheet would run as a formula. A text that already is an apostrophe and a formula
 * gets one more, so `unescapeFormula` gives back exactly what went in.
 */
export function escapeFormula(text: string): string {
  return runsAsFormula(text) || isEscaped(text) ? `'${text}` : text;
}

/** Take off the apostrophe `escapeFormula` added; any other text is returned as it is. */
export function unescapeFormula(text: string): string {
  return isEscaped(text) ? text.slice(1) : text;
}
