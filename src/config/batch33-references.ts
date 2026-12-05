import type { Reference } from '../lib/types';

/**
 * Sources for the batch 33 pages (PR #71, tier 3, not live), added on 5 Dec 2026 after each page below was opened and read.
 * Only what the page says is claimed. Still without a source, so these pages stay unpublished until one is found and read:
 * apparent power in volt-amperes, the square root of three for three-phase supplies, kW and kVA, and the number-base pair pages.
 * Never add a source that was not opened.
 */
const ACCESSED = '2026-12-05';

const OPENSTAX_AC_POWER: Reference = {
  title: 'University Physics Volume 2, 15.4 Power in an AC Circuit',
  publisher: 'OpenStax, Rice University',
  url: 'https://openstax.org/books/university-physics-volume-2/pages/15-4-power-in-an-ac-circuit',
  accessed: ACCESSED,
  supports:
    'The power that matters on an AC supply is the average power, which depends on the phase angle between current and voltage; the cosine of that angle is the power factor, the share of the theoretical maximum that is delivered.',
};

const RFC_20: Reference = {
  title: 'RFC 20: ASCII format for Network Interchange',
  publisher: 'Internet Engineering Task Force (RFC Editor)',
  url: 'https://www.rfc-editor.org/rfc/rfc20',
  accessed: ACCESSED,
  supports: 'The standard 7-bit ASCII character code, with a worked example: the letter "K" is the bits 1001011 (column 4, row 11).',
};

export const BATCH33_REFERENCES: ReadonlyMap<string, Reference[]> = new Map<string, Reference[]>([
  ['amps-to-watts-calculator', [OPENSTAX_AC_POWER]],
  ['kw-to-amps-calculator', [OPENSTAX_AC_POWER]],
  ['va-to-watts-calculator', [OPENSTAX_AC_POWER]],
  ['watts-to-va-calculator', [OPENSTAX_AC_POWER]],
  ['text-to-binary-converter', [RFC_20]],
  ['binary-to-text-converter', [RFC_20]],
]);
