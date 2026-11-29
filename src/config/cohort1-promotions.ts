import type { Reference } from '../lib/types';

/**
 * Calculators moved into Cohort 1 (tier 1, published) on top of the five that launched on 27 Nov 2026.
 * Owner decision of 29 Nov 2026: a wider Cohort 1 gives the promotion gate a sample larger than five pages.
 *
 * A calculator is listed here only when every source below was opened and read; the quotes in `supports` are what the page
 * states, not recollection. Each entry sets `tier: 1`, `publish: true` and attaches its references, nothing else: the
 * calculator's own file or generator is not edited. Add to this list through a pull request, never inline.
 * `references` can only be added for a page that was read (CLAUDE.md, item 20.12).
 */

const ACCESSED = '2026-11-29';

const NIST_B8: Reference = {
  title: 'NIST Guide to the SI, Appendix B.8: Factors for Units Listed Alphabetically',
  publisher: 'National Institute of Standards and Technology (NIST)',
  url: 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8',
  accessed: ACCESSED,
  supports: '',
};

const NIST_POUND: Reference = {
  title: 'NIST Guide to the SI, Footnotes (footnote 22)',
  publisher: 'National Institute of Standards and Technology (NIST)',
  url: 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-footnotes',
  accessed: ACCESSED,
  supports: 'The exact conversion factor for the avoirdupois pound, 4.535 923 7 E-01 kilograms (0.45359237 kg).',
};

const withSupport = (ref: Reference, supports: string): Reference => ({ ...ref, supports });

const CFPB_AMORTIZING: Reference = {
  title: 'Comment for 1026.43 - Minimum Standards for Transactions Secured by a Dwelling',
  publisher: 'Consumer Financial Protection Bureau',
  url: 'https://www.consumerfinance.gov/rules-policy/regulations/1026/Interp-43/',
  accessed: ACCESSED,
  supports:
    'The substantially equal, monthly, fully amortizing payment, with the worked example in comment 43(c)(5)(i)-5.i: $200,000 over 30 years at a fixed 7 percent is a payment of $1,331.',
};

const MIFFLIN: Reference = {
  title: 'A new predictive equation for resting energy expenditure in healthy individuals',
  publisher: 'The American Journal of Clinical Nutrition (Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO; 1990, 51(2): 241-247)',
  url: 'https://doi.org/10.1093/ajcn/51.2.241',
  accessed: ACCESSED,
  supports:
    'The Mifflin-St Jeor equation: resting energy expenditure = 10 x weight (kg) + 6.25 x height (cm) - 5 x age (years) + 5 for men and - 161 for women. The record was read through Europe PMC; the Harris-Benedict result on this page is not covered by this source.',
};

export interface Cohort1Promotion {
  readonly references: readonly Reference[];
}

const nist = (supports: string): Cohort1Promotion => ({ references: [withSupport(NIST_B8, supports)] });

export const COHORT1_PROMOTIONS: ReadonlyMap<string, Cohort1Promotion> = new Map<string, Cohort1Promotion>([
  // Conversions
  [
    'kg-to-pounds',
    { references: [NIST_POUND, withSupport(NIST_B8, 'The pound (avoirdupois) to kilogram row, 4.535 924 E-01 (rounded; footnote 22 gives the exact value).')] },
  ],
  [
    'pounds-to-kg',
    { references: [NIST_POUND, withSupport(NIST_B8, 'The pound (avoirdupois) to kilogram row, 4.535 924 E-01 (rounded; footnote 22 gives the exact value).')] },
  ],
  [
    'celsius-to-fahrenheit',
    nist('The degree Fahrenheit relations: t/degC = (t/degF - 32)/1.8 and T/K = (t/degF + 459.67)/1.8, with 32, 459.67 and 1.8 printed as exact.'),
  ],
  [
    'fahrenheit-to-celsius',
    nist('The degree Fahrenheit relations: t/degC = (t/degF - 32)/1.8 and T/K = (t/degF + 459.67)/1.8, with 32, 459.67 and 1.8 printed as exact.'),
  ],
  ['km-to-miles', nist('The mile (mi) rows: 1 mi = 1.609 344 E+03 m = 1.609 344 km, printed in boldface as exact.')],
  ['miles-to-feet', nist('The mile and foot rows: 1 mi = 1.609 344 E+03 m and 1 ft = 3.048 E-01 m, both exact, so a mile is exactly 5,280 feet.')],
  ['gallons-to-liters', nist('The gallon (U.S.) row: 1 gal = 3.785 412 liters, a value rounded to seven digits (not marked exact on this page).')],
  ['inches-to-feet', nist('The inch row (1 in = 2.54 E+00 cm) and the foot row (1 ft = 3.048 E-01 m), both printed in boldface as exact.')],
  ['cm-to-inches', nist('The inch row: 1 in = 2.54 E+00 cm = 2.54 E-02 m, printed in boldface as exact.')],
  // Loans
  ['loan-calculator', { references: [CFPB_AMORTIZING] }],
  ['auto-loan-calculator', { references: [CFPB_AMORTIZING] }],
  ['amortization-calculator', { references: [CFPB_AMORTIZING] }],
  // Health
  ['bmr-calculator', { references: [MIFFLIN] }],
]);
