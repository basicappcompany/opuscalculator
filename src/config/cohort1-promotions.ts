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

const openstax = (title: string, url: string, supports: string): Reference => ({
  title,
  publisher: 'OpenStax, Rice University',
  url,
  accessed: ACCESSED,
  supports,
});

const OPENSTAX_PERCENT: Reference = {
  title: 'Solve General Applications of Percent (Prealgebra, section 6.2)',
  publisher: 'OpenStax, Rice University',
  url: 'https://openstax.org/books/prealgebra/pages/6-2-solve-general-applications-of-percent',
  accessed: '2026-11-26',
  supports: 'Translating "what is A percent of B" and "A is what percent of B" into equations, and finding percent increase and percent decrease.',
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
  // Math
  [
    'quadratic-formula-calculator',
    {
      references: [
        openstax(
          '9.3 Solve Quadratic Equations Using the Quadratic Formula (Intermediate Algebra 2e)',
          'https://openstax.org/books/intermediate-algebra-2e/pages/9-3-solve-quadratic-equations-using-the-quadratic-formula',
          'The quadratic formula for ax^2 + bx + c = 0 with a not equal to 0, and the discriminant b^2 - 4ac: positive gives 2 real solutions, zero gives 1 real solution, negative gives 2 complex solutions. The vertex output is not covered by this page.',
        ),
      ],
    },
  ],
  [
    'pythagorean-theorem-calculator',
    {
      references: [
        openstax(
          '9.3 Use Properties of Angles, Triangles, and the Pythagorean Theorem (Prealgebra 2e)',
          'https://openstax.org/books/prealgebra-2e/pages/9-3-use-properties-of-angles-triangles-and-the-pythagorean-theorem',
          'The theorem: in a right triangle the sum of the squares of the two legs equals the square of the hypotenuse (a^2 + b^2 = c^2), with the hypotenuse opposite the 90 degree angle. The page works an example that finds the hypotenuse; finding a leg is the same relation rearranged.',
        ),
      ],
    },
  ],
  [
    'mean-median-mode-calculator',
    {
      references: [
        openstax(
          '2.5 Measures of the Center of the Data (Introductory Statistics 2e)',
          'https://openstax.org/books/introductory-statistics-2e/pages/2-5-measures-of-the-center-of-the-data',
          'The mean (the sum divided by the count), the median (the middle value, or the two middle values added and divided by two when n is even) and the mode (the most frequent value, with more than one mode possible). The range output is not covered by this page.',
        ),
      ],
    },
  ],
  [
    'fraction-calculator',
    {
      references: [
        openstax(
          'Ch. 4 Key Concepts (Prealgebra 2e)',
          'https://openstax.org/books/prealgebra-2e/pages/4-key-concepts',
          'Multiplying fractions (numerators and denominators multiplied), dividing (multiply by the reciprocal of the second), and adding or subtracting (convert to equivalent fractions with the least common denominator first).',
        ),
      ],
    },
  ],
  ['percentage-increase-calculator', { references: [OPENSTAX_PERCENT] }],
  ['percentage-decrease-calculator', { references: [OPENSTAX_PERCENT] }],
  [
    'gcd-lcm-calculator',
    {
      references: [
        openstax(
          '10.6 Introduction to Factoring Polynomials (Prealgebra 2e)',
          'https://openstax.org/books/prealgebra-2e/pages/10-6-introduction-to-factoring-polynomials',
          'The greatest common factor of numbers by prime factorization, with the example that the GCF of 24 and 36 is 12. The calculator uses the Euclidean algorithm, which this page does not describe; it gives the same result.',
        ),
        openstax(
          '2.5 Prime Factorization and the Least Common Multiple (Prealgebra 2e)',
          'https://openstax.org/books/prealgebra-2e/pages/2-5-prime-factorization-and-the-least-common-multiple',
          'The least common multiple by the prime factors method (find the prime factorizations, match primes in columns, bring down each column, multiply). The formula lcm = a x b / gcd is not stated on this page.',
        ),
      ],
    },
  ],
  // Finance
  [
    'vat-calculator',
    {
      references: [
        {
          title: 'Charge, reclaim and record VAT: Charging VAT',
          publisher: 'GOV.UK',
          url: 'https://www.gov.uk/charge-reclaim-record-vat',
          accessed: ACCESSED,
          supports:
            'Adding VAT: multiply the price excluding VAT by 1.2 at the 20% standard rate or 1.05 at the 5% reduced rate (60 x 1.2 = 72), and taking it out: divide by 1.2 or 1.05 (180 / 1.20 = 150). The page describes the UK rates as current on the date read; this calculator accepts any rate.',
        },
      ],
    },
  ],
  [
    'simple-interest-calculator',
    {
      references: [
        openstax(
          '6.3 Simple Interest (Contemporary Mathematics)',
          'https://openstax.org/books/contemporary-mathematics/pages/6-3-simple-interest',
          'The simple interest formula I = P x r x t (principal, annual rate as a decimal, time in years) and the total repaid T = P + I.',
        ),
      ],
    },
  ],
  // Loans
  ['loan-calculator', { references: [CFPB_AMORTIZING] }],
  ['auto-loan-calculator', { references: [CFPB_AMORTIZING] }],
  ['amortization-calculator', { references: [CFPB_AMORTIZING] }],
  // Health
  ['bmr-calculator', { references: [MIFFLIN] }],
]);
