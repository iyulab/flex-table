import { describe, it, expect, afterEach } from 'vitest';
import { calendarOpen } from '../../src/core/calendar-state';

/**
 * Escape inside an open calendar closes the calendar, not the table editor around it — the table asks the date picker
 * whether its calendar is open through the picker's published `open` state. Chromium below 125 publishes it as `--open`
 * (a plain name is refused), so the question has to read that form too; before, it said "closed" there, so the
 * table did not leave Escape to the calendar.
 */
class StatePicker extends HTMLElement {
  readonly internals = this.attachInternals();
}
if (!customElements.get('state-picker')) customElements.define('state-picker', StatePicker);

afterEach(() => { document.body.replaceChildren(); });

function picker(): StatePicker {
  const el = document.createElement('state-picker') as StatePicker;
  document.body.appendChild(el);
  return el;
}

describe('calendarOpen', () => {
  it('reads the plain `open` state', () => {
    const el = picker();
    expect(calendarOpen(el)).toBe(false);
    el.internals.states.add('open');
    expect(calendarOpen(el)).toBe(true);
    el.internals.states.delete('open');
    expect(calendarOpen(el)).toBe(false);
  });

  it('reads the `--open` form a Chromium below 125 publishes', () => {
    const el = picker();
    el.internals.states.add('--open');
    expect(calendarOpen(el)).toBe(true);
    el.internals.states.delete('--open');
    expect(calendarOpen(el)).toBe(false);
  });

  it('says no for an element that publishes nothing', () => {
    expect(calendarOpen(document.createElement('div'))).toBe(false);
  });
});
