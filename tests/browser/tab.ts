import { server, userEvent } from 'vitest/browser';

/**
 * Moves focus with Tab the way a keyboard user of this engine does. Safari on macOS leaves buttons out of the Tab order
 * unless a system setting says otherwise, and Option+Tab reaches them — a test that presses plain Tab there measures the
 * setting of the machine, not the component.
 */
const OPTION = server.browser === 'webkit' && /Mac/.test(navigator.platform);

export async function pressTab({ shift = false } = {}): Promise<void> {
  const tab = shift ? '{Shift>}{Tab}{/Shift}' : '{Tab}';
  await userEvent.keyboard(OPTION ? `{Alt>}${tab}{/Alt}` : tab);
}

/** The same for a key sequence that has Tab in it: `keys('Z{Tab}')`. */
export const keys = (sequence: string) => (OPTION ? sequence.replace(/\{Shift>\}\{Tab\}\{\/Shift\}|\{Tab\}/g, '{Alt>}$&{/Alt}') : sequence);
