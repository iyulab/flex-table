/**
 * `u-date-picker` publishes its calendar state as `:state(open)`. Chromium below 125 only takes `--`-prefixed state names,
 * so the picker publishes `--open` there and its selector is `:--open`; all three forms sit in one `:is()` so the ones an
 * engine does not know are dropped instead of failing the whole selector. Engines without custom states say no.
 */
export function calendarOpen(picker: Element): boolean {
  try {
    return picker.matches(':is(:state(open), :state(--open), :--open)');
  } catch {
    return false;
  }
}
