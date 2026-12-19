import type { Reference } from '../lib/types';

/**
 * Verified sources for the Cohort 2 (tier 2) calculators, added from 19 Dec 2026 so that cohort 2 can be published
 * (status item 20.30; CLAUDE.md item 20.12: a published calculator shows at least one source).
 *
 * Each source below was opened and read on the date in ACCESSED, and `supports` states only what the page shows, in the
 * page's own numbers (a short quote or a table row as printed). A factor the source does not print, or prints to fewer
 * digits than the calculator uses, is said so. A claim with no source this session is NOT listed: that page gets no entry
 * until a source is found and read. Never add a source that was not opened.
 */
const ACCESSED = '2026-12-19';

// ---------------------------------------------------------------------------------------------------------------
// NIST: units and constants
// ---------------------------------------------------------------------------------------------------------------

const NIST = 'National Institute of Standards and Technology (NIST)';

const b8 = (supports: string): Reference => ({
  title: 'NIST Guide to the SI, Appendix B.8: Factors for Units Listed Alphabetically',
  publisher: NIST,
  url: 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8',
  accessed: ACCESSED,
  supports,
});

const nistFootnotes = (supports: string): Reference => ({
  title: 'NIST Guide to the SI, Footnotes',
  publisher: NIST,
  url: 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-footnotes',
  accessed: ACCESSED,
  supports,
});

const nistPrefixes = (supports: string): Reference => ({
  title: 'Metric (SI) Prefixes',
  publisher: 'NIST Office of Weights and Measures',
  url: 'https://www.nist.gov/pml/owm/metric-si-prefixes',
  accessed: ACCESSED,
  supports,
});

const nistBinary = (supports: string): Reference => ({
  title: 'Prefixes for binary multiples',
  publisher: NIST,
  url: 'https://physics.nist.gov/cuu/Units/binary.html',
  accessed: ACCESSED,
  supports,
});

const nistChapter5 = (supports: string): Reference => ({
  title: 'NIST Guide to the SI, Chapter 5: Units Outside the SI',
  publisher: NIST,
  url: 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-5-units-outside-si',
  accessed: ACCESSED,
  supports,
});

const nistChapter4 = (supports: string): Reference => ({
  title: 'NIST Guide to the SI, Chapter 4: The Two Classes of SI Units and the SI Prefixes',
  publisher: NIST,
  url: 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-4-two-classes-si-units-and-si-prefixes',
  accessed: ACCESSED,
  supports,
});

const codata = (title: string, key: string, supports: string): Reference => ({
  title: `CODATA Value: ${title}`,
  publisher: `${NIST}, Fundamental Physical Constants`,
  url: `https://physics.nist.gov/cgi-bin/cuu/Value?${key}`,
  accessed: ACCESSED,
  supports,
});

const GRAVITY = codata(
  'standard acceleration of gravity',
  'gn',
  'The standard acceleration of gravity is 9.806 65 m s-2, with an uncertainty listed as exact: the 9.80665 m/s² the calculator uses for one g.',
);
const GAS_CONSTANT = codata(
  'molar gas constant',
  'r',
  'The molar gas constant is 8.314 462 618... J mol-1 K-1, with an uncertainty listed as exact: the R the calculator uses.',
);
const NEWTON_G = codata(
  'Newtonian constant of gravitation',
  'bg',
  'The Newtonian constant of gravitation is 6.674 30 x 10-11 m3 kg-1 s-2, with a standard uncertainty of 0.000 15 x 10-11 (the 2022 CODATA value), so it is known to about five digits.',
);
const LIGHT_SPEED = codata(
  'speed of light in vacuum',
  'c',
  'The speed of light in vacuum is 299 792 458 m s-1, with an uncertainty listed as exact: the speed the calculator uses for light and radio waves in vacuum.',
);

// ---------------------------------------------------------------------------------------------------------------
// OpenStax: physics textbooks (open licence, Rice University)
// ---------------------------------------------------------------------------------------------------------------

const openstax = (title: string, path: string, supports: string): Reference => ({
  title,
  publisher: 'OpenStax, Rice University',
  url: `https://openstax.org/books/${path}`,
  accessed: ACCESSED,
  supports,
});

const OHMS_LAW = openstax(
  'University Physics Volume 2, 9.4 Ohm’s Law',
  'university-physics-volume-2/pages/9-4-ohms-law',
  'Ohm’s law, V = IR: the voltage across an object is its resistance times the current, and the slope of the voltage-current line is the resistance ("the voltage divided by the current").',
);
const ELECTRIC_POWER = openstax(
  'University Physics Volume 2, 9.5 Electrical Energy and Power',
  'university-physics-volume-2/pages/9-5-electrical-energy-and-power',
  'The electric power of a device is P = IV, and the power dissipated by a resistor is P = I²R = V²/R.',
);
const KINETIC_ENERGY = openstax(
  'University Physics Volume 1, 7.2 Kinetic Energy',
  'university-physics-volume-1/pages/7-2-kinetic-energy',
  'The kinetic energy of a particle is one-half the product of its mass and the square of its speed, K = ½ m v².',
);
const NEWTON_SECOND = openstax(
  'University Physics Volume 1, 5.3 Newton’s Second Law',
  'university-physics-volume-1/pages/5-3-newtons-second-law',
  'Newton’s second law in scalar form, F = ma: the net force on an object is its mass times its acceleration.',
);
const CONSTANT_ACCELERATION = openstax(
  'University Physics Volume 1, 3.4 Motion with Constant Acceleration',
  'university-physics-volume-1/pages/3-4-motion-with-constant-acceleration',
  'For constant acceleration along a line: v = v0 + at, x = x0 + v0 t + ½ a t² and v² = v0² + 2a(x − x0).',
);
const POWER_AS_RATE = openstax(
  'University Physics Volume 1, 7.4 Power',
  'university-physics-volume-1/pages/7-4-power',
  'Power is the rate of doing work: average power is the work done in an interval divided by the interval. The page gives one horsepower as 746 W, the rounded form of the 745.7 W the calculator uses.',
);
const CAPACITOR_ENERGY = openstax(
  'University Physics Volume 2, 8.3 Energy Stored in a Capacitor',
  'university-physics-volume-2/pages/8-3-energy-stored-in-a-capacitor',
  'The energy stored in a capacitor is U = ½ C V² (equivalently ½ Q²/C or ½ QV), using C = Q/V, so the charge is Q = CV.',
);
const SOUND_LEVEL = openstax(
  'University Physics Volume 1, 17.3 Sound Intensity',
  'university-physics-volume-1/pages/17-3-sound-intensity',
  'The decibel level of a sound intensity is β = 10 log₁₀(I/I₀), measured against a reference intensity at the threshold of hearing. This backs the 10 log₁₀ power-ratio form, not the 20 log₁₀ amplitude form.',
);

// ---------------------------------------------------------------------------------------------------------------
// The pages
// ---------------------------------------------------------------------------------------------------------------

const DAY = nistChapter5('Table 6 gives 1 min = 60 s, 1 h = 60 min = 3600 s and 1 d = 24 h = 86 400 s for the minute, hour and day.');
const CELSIUS = [
  nistChapter4(
    'Section 4.2.1.1: Celsius temperature is t = T − T0, where T0 = 273.15 K by definition, and the degree Celsius is equal in magnitude to the kelvin.',
  ),
  b8('The degree Celsius to kelvin entry is the relation T/K = t/°C + 273.15, not a multiplier.'),
];
const CAL_TH = b8('The thermochemical calorie (cal th) is 4.184 J, printed in boldface, which the page marks as exact.');
const CAL_NOTE = nistFootnotes(
  'Footnotes 9 and 10: the subscripts "th" and "IT" mark thermochemical and International Table calories, and cal th = 4.184 J exactly.',
);

// ---------------------------------------------------------------------------------------------------------------
// OpenStax: mathematics and statistics (read 2026-12-20)
// ---------------------------------------------------------------------------------------------------------------

const READ_2 = '2026-12-19'; // UTC date of the reads (the reference rule checks against the UTC clock)
const openstax2 = (title: string, path: string, supports: string): Reference => ({ ...openstax(title, path, supports), accessed: READ_2 });

const PERCENT = openstax2(
  'Prealgebra 2e, 6.1 Understand Percent',
  'prealgebra-2e/pages/6-1-understand-percent',
  'To convert a decimal to a percent, move the decimal point two places to the right and add the percent sign; to convert a percent to a decimal, move it two places to the left; a percent is a ratio with denominator 100.',
);
const DECIMALS = openstax2(
  'Prealgebra 2e, 5.1 Decimals',
  'prealgebra-2e/pages/5-1-decimals',
  'Decimals are rounded by looking at the digit to the right of the place value: if it is 5 or more, add 1 to the digit in the given place, otherwise leave it. A decimal is converted to a fraction by the place value of its farthest right digit, then simplified.',
);
const DECIMALS_FRACTIONS = openstax2(
  'Prealgebra 2e, 5.3 Decimals and Fractions',
  'prealgebra-2e/pages/5-3-decimals-and-fractions',
  'To convert a fraction to a decimal, divide the numerator by the denominator (3/4 = 0.75); a repeating decimal is one in which the last digit or group of digits repeats endlessly.',
);
const RATIOS = openstax2(
  'Prealgebra 2e, 5.6 Ratios and Rate',
  'prealgebra-2e/pages/5-6-ratios-and-rate',
  'A ratio compares two numbers or quantities measured in the same unit, and a ratio written in fraction form should be simplified.',
);
const PROPORTIONS = openstax2(
  'Prealgebra 2e, 6.5 Solve Proportions and their Applications',
  'prealgebra-2e/pages/6-5-solve-proportions-and-their-applications',
  'A proportion states that two ratios or rates are equal, a/b = c/d; it is solved by setting the cross products (each denominator times the opposite numerator) equal.',
);
const MIXED_NUMBERS = openstax2(
  'Prealgebra 2e, 4.1 Visualize Fractions',
  'prealgebra-2e/pages/4-1-visualize-fractions',
  'Mixed number to improper fraction: multiply the whole number by the denominator, add the numerator, and write the sum over the original denominator. Improper fraction to mixed number: divide the denominator into the numerator.',
);
const SCIENTIFIC = openstax2(
  'Prealgebra 2e, 10.5 Integer Exponents and Scientific Notation',
  'prealgebra-2e/pages/10-5-integer-exponents-and-scientific-notation',
  'A number is in scientific notation when it is a \u00d7 10\u207f with a at least 1 and less than 10 and n an integer.',
);
const DIVISION = openstax2(
  'Prealgebra 2e, 1.5 Divide Whole Numbers',
  'prealgebra-2e/pages/1-5-divide-whole-numbers',
  'The number divided is the dividend and the number dividing it the divisor; what is left over is the remainder, and a division is checked by multiplying the quotient by the divisor and adding the remainder (3 \u00d7 8 + 4 = 28).',
);
const RECTANGLES = openstax2(
  'Prealgebra 2e, 9.4 Use Properties of Rectangles, Triangles, and Trapezoids',
  'prealgebra-2e/pages/9-4-use-properties-of-rectangles-triangles-and-trapezoids',
  'The perimeter of a rectangle is twice the length plus twice the width, its area is the length times the width, and the area of a triangle is one-half the base times the height.',
);
const CIRCLES = openstax2(
  'Prealgebra 2e, 9.5 Solve Geometry Applications: Circles and Irregular Figures',
  'prealgebra-2e/pages/9-5-solve-geometry-applications-circles-and-irregular-figures',
  'The circumference of a circle is C = 2\u03c0r and its area is A = \u03c0r\u00b2, with the diameter d = 2r.',
);
const SOLIDS = openstax2(
  'Prealgebra 2e, 9.6 Solve Geometry Applications: Volume and Surface Area',
  'prealgebra-2e/pages/9-6-solve-geometry-applications-volume-and-surface-area',
  'Volumes: rectangular solid V = LWH, cube V = s\u00b3, cylinder V = \u03c0r\u00b2h, cone V = \u2153\u03c0r\u00b2h, sphere V = 4/3 \u03c0r\u00b3. Surface areas: cube 6s\u00b2, cylinder 2\u03c0r\u00b2 + 2\u03c0rh, sphere 4\u03c0r\u00b2. It does not give the surface area of a cone.',
);
const PYTHAGORAS = openstax2(
  'Prealgebra 2e, 9.3 Use Properties of Angles, Triangles, and the Pythagorean Theorem',
  'prealgebra-2e/pages/9-3-use-properties-of-angles-triangles-and-the-pythagorean-theorem',
  'In any right triangle the sum of the squares of the two legs equals the square of the hypotenuse, a\u00b2 + b\u00b2 = c\u00b2.',
);
const SIG_FIGS = openstax2(
  'Chemistry 2e, 1.5 Measurement Uncertainty, Accuracy, and Precision',
  'chemistry-2e/pages/1-5-measurement-uncertainty-accuracy-and-precision',
  'Captive zeros (between digits) are always significant, leading zeros never are, and for a number with no decimal point it is prudent to assume trailing zeros are not significant. A dropped 5 with nothing after it rounds to whichever neighbour leaves an even retained digit.',
);
const LAW_OF_SINES = openstax2(
  'Precalculus 2e, 8.1 Non-right Triangles: Law of Sines',
  'precalculus-2e/pages/8-1-non-right-triangles-law-of-sines',
  'The law of sines is sin \u03b1 / a = sin \u03b2 / b = sin \u03b3 / c. Two sides and a non-included angle (SSA) may give one solution, two solutions or none; its examples show two triangles for one input and no triangle where sin \u03b1 comes out at 1.915.',
);
const HERON = openstax2(
  'Precalculus 2e, 8.2 Non-right Triangles: Law of Cosines',
  'precalculus-2e/pages/8-2-non-right-triangles-law-of-cosines',
  'Heron\u2019s formula finds the area of a triangle whose three sides a, b and c are known, using s = (a + b + c)/2, one half of the perimeter; the area is the square root of s(s \u2212 a)(s \u2212 b)(s \u2212 c) (worked example: sides 10, 15, 7 give about 29.4).',
);
const SPREAD = openstax2(
  'Introductory Statistics 2e, 2.7 Measures of the Spread of the Data',
  'introductory-statistics-2e/pages/2-7-measures-of-the-spread-of-the-data',
  'A population variance divides by N, a sample variance by n \u2212 1, and the standard deviation is the square root of the variance.',
);
const LOCATION = openstax2(
  'Introductory Statistics 2e, 2.3 Measures of the Location of the Data',
  'introductory-statistics-2e/pages/2-3-measures-of-the-location-of-the-data',
  'Quartiles and percentiles locate data; the interquartile range is IQR = Q3 \u2212 Q1; the position of a percentile is i = k/100 (n + 1); a value is a suspected outlier if it is more than 1.5 \u00d7 IQR beyond the quartiles.',
);
const PROBABILITY_RULES = [
  openstax2(
    'Introductory Statistics 2e, 3.2 Independent and Mutually Exclusive Events',
    'introductory-statistics-2e/pages/3-2-independent-and-mutually-exclusive-events',
    'Events A and B are independent if P(A AND B) = P(A) P(B); mutually exclusive events cannot occur at the same time, so P(A AND B) = 0.',
  ),
  openstax2(
    'Introductory Statistics 2e, 3.3 Two Basic Rules of Probability',
    'introductory-statistics-2e/pages/3-3-two-basic-rules-of-probability',
    'The addition rule is P(A OR B) = P(A) + P(B) \u2212 P(A AND B), and the multiplication rule is P(A AND B) = P(B) P(A | B).',
  ),
];

const MATH_AND_STATISTICS: [string, Reference[]][] = [
  ['decimal-to-percent-calculator', [PERCENT, DECIMALS]],
  ['decimal-to-fraction-calculator', [DECIMALS]],
  ['fraction-to-decimal-calculator', [DECIMALS_FRACTIONS]],
  ['rounding-calculator', [DECIMALS, SIG_FIGS]],
  ['significant-figures-calculator', [SIG_FIGS]],
  ['scientific-notation-calculator', [SCIENTIFIC]],
  ['ratio-calculator', [RATIOS, PROPORTIONS]],
  ['mixed-number-calculator', [MIXED_NUMBERS]],
  ['long-division-calculator', [DIVISION]],
  ['area-calculator', [RECTANGLES, CIRCLES]],
  ['volume-calculator', [SOLIDS]],
  ['square-area-perimeter-calculator', [RECTANGLES, PYTHAGORAS]],
  ['rectangle-area-perimeter-calculator', [RECTANGLES, PYTHAGORAS]],
  ['triangle-area-calculator', [HERON]],
  ['circle-area-circumference-calculator', [CIRCLES]],
  ['right-triangle-calculator', [PYTHAGORAS, RECTANGLES]],
  ['law-of-sines-calculator', [LAW_OF_SINES]],
  ['standard-deviation-calculator', [SPREAD]],
  ['variance-calculator', [SPREAD]],
  ['percentile-calculator', [LOCATION]],
  ['quartile-calculator', [LOCATION]],
  ['probability-calculator', PROBABILITY_RULES],
];

// ---------------------------------------------------------------------------------------------------------------
// Finance (read 2026-12-20, except the CFPB amortizing comment, read 2026-11-29)
// ---------------------------------------------------------------------------------------------------------------

const external = (title: string, publisher: string, url: string, supports: string, accessed: string = READ_2): Reference => ({
  title,
  publisher,
  url,
  accessed,
  supports,
});

const COMPOUND_INTEREST = openstax2(
  'Contemporary Mathematics, 6.4 Compound Interest',
  'contemporary-mathematics/pages/6-4-compound-interest',
  'With interest compounded n times a year for t years the amount is A = P(1 + r/n)^(nt), and the effective annual yield is Y = (1 + r/n)^n \u2212 1, the equivalent annual simple interest rate.',
);
const SAVINGS_ANNUITY = openstax2(
  'Contemporary Mathematics, 6.6 Methods of Savings',
  'contemporary-mathematics/pages/6-6-methods-of-savings',
  'The future value of an ordinary annuity (deposits at the end of each period) is FV = pmt \u00d7 ((1 + r/n)^(nt) \u2212 1) \u00f7 (r/n), and the deposit needed to reach a goal is pmt = FV \u00d7 (r/n) \u00f7 ((1 + r/n)^(nt) \u2212 1).',
);
const LOAN_PAYMENT = openstax2(
  'Contemporary Mathematics, 6.8 The Basics of Loans',
  'contemporary-mathematics/pages/6-8-the-basics-of-loans',
  'The payment on an amortized loan is pmt = P r (1 + r)^n \u00f7 ((1 + r)^n \u2212 1) with r the rate per period and n the number of payments; loan amortization is the process of working out how much of each payment goes to principal.',
);
const ANNUITIES = openstax2(
  'Principles of Finance, 8.2 Annuities',
  'principles-finance/pages/8-2-annuities',
  'For an ordinary annuity the present value is PV = PYMT \u00d7 (1 \u2212 1/(1 + r)^n) \u00f7 r and the future value is FV = PYMT \u00d7 ((1 + r)^N \u2212 1) \u00f7 r; an annuity due is solved as an ordinary annuity and multiplied by (1 + i) once more.',
);
const STATED_EFFECTIVE = openstax2(
  'Principles of Finance, 8.4 Stated versus Effective Rates',
  'principles-finance/pages/8-4-stated-versus-effective-rates',
  'Because compounding occurs more than once a year the true annual rate is higher than the stated one: its example compounds 1.5% a month to an effective 19.562% a year, not 18%.',
);
const BREAK_EVEN = openstax2(
  'Principles of Accounting, Volume 2: Managerial Accounting, 3.2 Calculate a Break-Even Point in Units and Dollars',
  'principles-managerial-accounting/pages/3-2-calculate-a-break-even-point-in-units-and-dollars',
  'The break-even point in units is total fixed costs divided by the contribution margin per unit, where the contribution margin is the sales price less the variable cost per unit (its example: $18,000 \u00f7 $80 = 225 units).',
);
const APR_RULE = external(
  '\u00a7 1026.22 Determination of annual percentage rate (Regulation Z)',
  'Consumer Financial Protection Bureau',
  'https://www.consumerfinance.gov/rules-policy/regulations/1026/22/',
  'The annual percentage rate is a measure of the cost of credit, expressed as a yearly rate, determined by the actuarial method or the United States Rule method; under the actuarial method an unpaid finance charge is added to the amount financed.',
);
const CARD_RATE = external(
  'What is a "daily periodic rate" on a credit card?',
  'Consumer Financial Protection Bureau',
  'https://www.consumerfinance.gov/ask-cfpb/what-is-a-daily-periodic-rate-on-a-credit-card-en-46/',
  'A card\u2019s daily periodic rate can generally be found by dividing the APR by 360 or 365; interest is the rate times the amount owed at the end of each day and is added to the balance. The calculator instead applies APR \u00f7 12 once a month, so a real statement can differ a little.',
);
const POINTS_BREAK_EVEN = external(
  'Data Spotlight: Trends in discount points amid rising interest rates',
  'Consumer Financial Protection Bureau',
  'https://www.consumerfinance.gov/data-research/research-reports/data-spotlight-trends-in-discount-points-amid-rising-interest-rates/',
  'The break-even point of paying an up-front cost for a lower rate can be roughly estimated by dividing the cost (there, of discount points) by the borrower\u2019s monthly savings.',
);
const CFPB_AMORTIZING = external(
  'Comment for 1026.43 - Minimum Standards for Transactions Secured by a Dwelling',
  'Consumer Financial Protection Bureau',
  'https://www.consumerfinance.gov/rules-policy/regulations/1026/Interp-43/',
  'The substantially equal, monthly, fully amortizing payment, with the worked example in comment 43(c)(5)(i)-5.i: $200,000 over 30 years at a fixed 7 percent is a payment of $1,331.',
  '2026-11-29',
);
const IRS_401K_LIMITS = external(
  'Retirement topics - 401(k) and profit-sharing plan contribution limits',
  'Internal Revenue Service',
  'https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-401k-and-profit-sharing-plan-contribution-limits',
  'The elective deferral limit is $24,500 in 2026, with a catch-up of $8,000 in 2026 (a higher $11,250 for ages 60 to 63); the overall annual limit counts elective deferrals together with employer matching contributions.',
);
const IRS_MATCH = external(
  'Matching contributions help you save more for retirement',
  'Internal Revenue Service',
  'https://www.irs.gov/retirement-plans/matching-contributions-help-you-save-more-for-retirement',
  'An employer match is a contribution made if you contribute from your salary; a formula such as 50% of your contributions up to 5% of salary pays $600 on $1,200 contributed from a $30,000 salary.',
);
const IRS_ROTH = external(
  'Roth comparison chart',
  'Internal Revenue Service',
  'https://www.irs.gov/retirement-plans/roth-comparison-chart',
  'Roth IRA contributions are made with after-tax dollars, and withdrawals of contributions and earnings are not taxed provided it is a qualified distribution.',
);

const FINANCE: [string, Reference[]][] = [
  ['future-value-calculator', [COMPOUND_INTEREST, SAVINGS_ANNUITY, ANNUITIES]],
  ['savings-goal-calculator', [COMPOUND_INTEREST, SAVINGS_ANNUITY]],
  ['annuity-payout-calculator', [ANNUITIES, LOAN_PAYMENT]],
  ['apr-calculator', [APR_RULE, LOAN_PAYMENT]],
  ['effective-interest-rate-calculator', [COMPOUND_INTEREST, STATED_EFFECTIVE]],
  ['interest-rate-calculator', [ANNUITIES, LOAN_PAYMENT]],
  ['cd-calculator', [COMPOUND_INTEREST]],
  ['emi-calculator', [LOAN_PAYMENT]],
  ['credit-card-payoff-calculator', [CARD_RATE]],
  ['401k-calculator', [IRS_401K_LIMITS, IRS_MATCH]],
  ['roth-ira-calculator', [IRS_ROTH, ANNUITIES]],
  ['retirement-calculator', [ANNUITIES, COMPOUND_INTEREST]],
  ['refinance-calculator', [LOAN_PAYMENT, POINTS_BREAK_EVEN]],
  ['break-even-point-calculator', [BREAK_EVEN]],
  ['us-15-year-mortgage-calculator', [CFPB_AMORTIZING, LOAN_PAYMENT]],
  ['us-30-year-mortgage-calculator', [CFPB_AMORTIZING, LOAN_PAYMENT]],
  ['uk-25-year-mortgage-calculator', [LOAN_PAYMENT]],
  ['au-30-year-mortgage-calculator', [LOAN_PAYMENT]],
  ['in-20-year-mortgage-calculator', [LOAN_PAYMENT]],
  ['ca-25-year-mortgage-calculator', [LOAN_PAYMENT, COMPOUND_INTEREST]],
];

// ---------------------------------------------------------------------------------------------------------------
// Health (read 2026-12-19 UTC, except Mifflin-St Jeor, read 2026-11-29)
// ---------------------------------------------------------------------------------------------------------------

const MIFFLIN = external(
  'A new predictive equation for resting energy expenditure in healthy individuals',
  'The American Journal of Clinical Nutrition (Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO; 1990, 51(2): 241-247)',
  'https://doi.org/10.1093/ajcn/51.2.241',
  'The Mifflin-St Jeor equation: resting energy expenditure = 10 x weight (kg) + 6.25 x height (cm) - 5 x age (years) + 5 for men and - 161 for women. The record was read through Europe PMC; the Harris-Benedict result on this page is not covered by this source.',
  '2026-11-29',
);
const FAO_PAL = external(
  'Human energy requirements, section 5: Energy requirements of adults',
  'Food and Agriculture Organization of the United Nations',
  'https://www.fao.org/4/y5686e/y5686e07.htm',
  'The physical activity level is PAL = TEE/BMR (24-hour energy expenditure over basal metabolic rate), with Table 5.3 ranges of 1.40\u20131.69 for a sedentary or light lifestyle, 1.70\u20131.99 for an active or moderately active one and 2.00\u20132.40 for a vigorous one. The calculator\u2019s own multipliers (1.2 to 1.9) are a common convention and are not taken from this table.',
);
const CDC_PREGNANCY_WEIGHT = external(
  'Weight Gain During Pregnancy',
  'Centers for Disease Control and Prevention',
  'https://www.cdc.gov/maternal-infant-health/pregnancy-weight/index.html',
  'Recommended total weight gain for one baby by pre-pregnancy BMI: under 18.5, 28\u201340 pounds; 18.5\u201324.9, 25\u201335 pounds; 25.0\u201329.9, 15\u201325 pounds; 30.0\u201339.9, 11\u201320 pounds. The page does not give a weekly rate of gain.',
);
const CDC_SLEEP = external(
  'About Sleep',
  'Centers for Disease Control and Prevention',
  'https://www.cdc.gov/sleep/about/index.html',
  'Recommended sleep for adults is 7 or more hours for ages 18\u201360, 7\u20139 hours for 61\u201364 and 7\u20138 hours for 65 and older; the page says the hours needed change with age. It does not describe 90-minute sleep cycles.',
);
const PROTEIN_RDA = external(
  'Optimizing Protein Intake in Adults: Interpretation and Application of the Recommended Dietary Allowance Compared with the Acceptable Macronutrient Distribution Range',
  'Advances in Nutrition (Wolfe RR, Cifelli AM, Kostas G, Kim IY; 2017, 8(2): 266-275)',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC5347101/',
  'The RDA for protein for adults 18 and older is 0.8 g per kg of body weight a day and has been essentially unchanged for more than 70 years. The higher ranges the calculator offers for exercise are not taken from this page.',
);
const NIH_WEIGHT_PLANNER = external(
  'NIH Body Weight Planner',
  'National Institute of Diabetes and Digestive and Kidney Diseases (NIH), Diabetes Discoveries & Practice',
  'https://www.niddk.nih.gov/health-information/professionals/diabetes-discoveries-practice/nih-body-weight-planner',
  'The page describes the 3500 calorie per pound rule as used for decades and says the body offsets a calorie deficit over time, so you lose much less weight than the rule promises. The calculator\u2019s 7,700 kcal per kilogram is its metric form and is not printed on this page.',
);
const IBW_DEVINE = external(
  'Ideal body weight: a commentary',
  'Clinical Nutrition ESPEN (Chichester S, Holmes TM, Hubbard J; 2021, 46: 246-250)',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC8646317/',
  'Table 1 gives the Devine (1974) formula: ideal body weight for men 50 kg + 2.3 kg per inch over 5 feet, and for women 45.5 kg + 2.3 kg per inch over 5 feet.',
);
const BOER_LBM = external(
  'Quantitative Body Mass Characterization Before and After Head and Neck Cancer Radiotherapy: A Challenge of Height-Weight Formulae Using Computed Tomography Measurement',
  'Oral Oncology (Chamchod S et al.; 2016, 61: 62-69)',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC5079277/',
  'The Boer lean body mass formulas: men 0.407 \u00d7 weight (kg) + 0.267 \u00d7 height (cm) \u2212 19.2; women 0.252 \u00d7 weight + 0.473 \u00d7 height \u2212 48.3. In that study these formulas overestimated CT-measured lean mass (by 5.9 kg on average before therapy), so they are estimates.',
);
const AHA_TARGET = external(
  'Target Heart Rates Chart',
  'American Heart Association',
  'https://www.heart.org/en/healthy-living/fitness/fitness-basics/target-heart-rates',
  'Maximum heart rate is about 220 minus your age; target heart rate is about 50\u201370% of maximum for moderate activity and about 70\u201385% for vigorous activity. The Tanaka formula (208 \u2212 0.7 \u00d7 age) is not on this page.',
);

const HEALTH: [string, Reference[]][] = [
  ['calorie-calculator', [MIFFLIN, FAO_PAL]],
  ['tdee-calculator', [MIFFLIN, FAO_PAL]],
  ['pregnancy-weight-gain-calculator', [CDC_PREGNANCY_WEIGHT]],
  ['sleep-calculator', [CDC_SLEEP]],
  ['protein-calculator', [PROTEIN_RDA]],
  ['calorie-deficit-calculator', [NIH_WEIGHT_PLANNER]],
  ['ideal-weight-calculator', [IBW_DEVINE]],
  ['lean-body-mass-calculator', [BOER_LBM]],
  ['heart-rate-zone-calculator', [AHA_TARGET]],
];

// ---------------------------------------------------------------------------------------------------------------
// Food, ecology and gardening (read 2026-12-19 UTC). The USDA FSIS pages refused the fetch tool (403), so cooking
// temperatures and times stay unsourced until another readable source is found.
// ---------------------------------------------------------------------------------------------------------------

const KITCHEN_UNITS = b8(
  'Millilitre values to the printed digits: teaspoon 4.928 922 E+00, tablespoon 1.478 676 E+01, U.S. fluid ounce 2.957 353 E+01, U.S. cup 2.365 882 E+02 and U.S. liquid gallon 3.785 412 E+00 L. Which cup a recipe means (metric, legal or US customary) is not decided by this page.',
);
const WIND_POWER = external(
  'Small Wind Guidebook',
  'U.S. Department of Energy, WINDExchange',
  'https://www.energy.gov/cmei/systems/windexchange/small-wind-guidebook',
  'Power = Cp \u00d7 \u00bd \u00d7 \u03c1 \u00d7 A \u00d7 V\u00b3, with \u03c1 the air density (kg/m\u00b3), A the rotor swept area (m\u00b2) and V the wind speed (m/s); the power coefficient Cp ranges from 0.25 to 0.45 with a theoretical maximum of 0.59. The page was read to about 40,000 characters; the 16/27 form of the Betz limit and the 1.225 kg/m\u00b3 density were not confirmed from it.',
);
const EPA_HOME_WATER = external(
  'Statistics and Facts',
  'U.S. Environmental Protection Agency, WaterSense',
  'https://www.epa.gov/watersense/statistics-and-facts',
  'Each American uses an average of 82 gallons of water a day at home (USGS, Estimated Use of Water in the United States in 2015), about 310 litres. This is a national average to compare a household against; the calculator\u2019s per-person input is the visitor\u2019s own.',
);

const FOOD_AND_GARDEN: [string, Reference[]][] = [
  ['cooking-measurement-converter', [KITCHEN_UNITS]],
  [
    'butter-stick-calculator',
    [
      b8(
        'The avoirdupois ounce is 2.834 952 E+01 g to the printed digits, the cup 2.365 882 E+02 mL and the tablespoon 1.478 676 E+01 mL (sixteen to the cup). That a US stick of butter is half a cup, 4 oz or 8 tablespoons is a retail convention not stated on this page.',
      ),
    ],
  ],
  [
    'coffee-calculator',
    [
      b8(
        'The U.S. fluid ounce is 2.957 353 E+01 mL to the printed digits (the calculator uses 29.57), which turns cups of fluid ounces into millilitres. The coffee-to-water ratios are not taken from this page.',
      ),
    ],
  ],
  [
    'coffee-to-water-ratio-calculator',
    [b8('The U.S. cup is 2.365 882 E+02 mL to the printed digits (the calculator uses 236.588). The brew ratios are not taken from this page.')],
  ],
  [
    'turkey-size-calculator',
    [
      nistFootnotes(
        'Footnote 22: the exact conversion factor for the avoirdupois pound is 4.535 923 7 E-01 (kg). The pounds per guest are not taken from this page.',
      ),
    ],
  ],
  ['water-demand-calculator', [EPA_HOME_WATER]],
];

const ENERGY_AND_FOOTPRINT: [string, Reference[]][] = [['wind-turbine-calculator', [WIND_POWER]]];

// ---------------------------------------------------------------------------------------------------------------
// Chemistry and biology (OpenStax Chemistry 2e and Biology 2e, read 2026-12-19 UTC)
// ---------------------------------------------------------------------------------------------------------------

const MOLARITY = openstax2(
  'Chemistry 2e, 3.3 Molarity',
  'chemistry-2e/pages/3-3-molarity',
  'Molarity is the number of moles of solute in exactly 1 litre of solution, and the dilution equation is C1V1 = C2V2 (M1L1 = M2L2 for molarities).',
);
const MOLE = openstax2(
  'Chemistry 2e, 3.1 Formula Mass and the Mole Concept',
  'chemistry-2e/pages/3-1-formula-mass-and-the-mole-concept',
  'The molar mass is the mass in grams of 1 mole of a substance, the mole is 6.02214076 \u00d7 10\u00b2\u00b3 entities, and moles come from dividing mass by molar mass. The page was read to about 40,000 of 57,800 characters.',
);
const PH_POH = openstax2(
  'Chemistry 2e, 14.2 pH and pOH',
  'chemistry-2e/pages/14-2-ph-and-poh',
  'pH = \u2212log[H3O+] and pOH = \u2212log[OH\u2212]; at 25 \u00b0C Kw is 1.0 \u00d7 10\u207b\u00b9\u2074, so pH + pOH = 14.00.',
);
const BUFFERS = openstax2(
  'Chemistry 2e, 14.6 Buffers',
  'chemistry-2e/pages/14-6-buffers',
  'The Henderson-Hasselbalch equation is pH = pKa + log([A\u2212]/[HA]), used to calculate the pH of buffer solutions.',
);
const FREE_ENERGY = openstax2(
  'Chemistry 2e, 16.4 Free Energy',
  'chemistry-2e/pages/16-4-free-energy',
  'At constant temperature and pressure \u0394G = \u0394H \u2212 T\u0394S; a negative \u0394G is spontaneous, a positive one nonspontaneous and zero is equilibrium, and at equilibrium T = \u0394H/\u0394S. The page was read to about 40,000 of 48,600 characters.',
);
const FIRST_ORDER = openstax2(
  'Chemistry 2e, 12.4 Integrated Rate Laws',
  'chemistry-2e/pages/12-4-integrated-rate-laws',
  'For a first-order reaction the half-life is t1/2 = 0.693/k, independent of concentration.',
);
const DECAY = openstax2(
  'Chemistry 2e, 21.3 Radioactive Decay',
  'chemistry-2e/pages/21-3-radioactive-decay',
  'The decay constant is \u03bb = ln 2 / t1/2 = 0.693/t1/2 and the amount left is Nt = N0 e^(\u2212\u03bbt), with N0 the initial number of nuclei or moles. The page was read to about 40,000 of 54,700 characters.',
);
const YIELDS = openstax2(
  'Chemistry 2e, 4.4 Reaction Yields',
  'chemistry-2e/pages/4-4-reaction-yields',
  'Percent yield = actual yield / theoretical yield \u00d7 100%.',
);
const TITRATION = openstax2(
  'Chemistry 2e, 4.5 Quantitative Chemical Analysis',
  'chemistry-2e/pages/4-5-quantitative-chemical-analysis',
  'A titration measures the titrant volume needed to react completely with the analyte, and the analyte amount follows from the mole ratio in the balanced equation (worked example: 35.23 mL of 0.250 M NaOH against 50.00 mL of HCl gives 0.176 M).',
);
const BALANCING = openstax2(
  'Chemistry 2e, 4.1 Writing and Balancing Chemical Equations',
  'chemistry-2e/pages/4-1-writing-and-balancing-chemical-equations',
  'A balanced equation has equal numbers of atoms of each element on the reactant and product sides. Solving for the coefficients as a linear system, as the calculator does, is not described on this page.',
);
const IDEAL_GAS = openstax2(
  'Chemistry 2e, 9.2 Relating Pressure, Volume, Amount, and Temperature: The Ideal Gas Law',
  'chemistry-2e/pages/9-2-relating-pressure-volume-amount-and-temperature-the-ideal-gas-law',
  'The ideal gas law is PV = nRT, with R given as 0.08206 L atm mol\u207b\u00b9 K\u207b\u00b9 or 8.314 kPa L mol\u207b\u00b9 K\u207b\u00b9. The page was read to about 40,000 of 54,900 characters.',
);
const HARDY_WEINBERG = openstax2(
  'Biology 2e, 19.1 Population Evolution',
  'biology-2e/pages/19-1-population-evolution',
  'With two alleles, p + q = 1 and the genotype frequencies sum to one: p\u00b2 + 2pq + q\u00b2 = 1; the principle assumes an infinitely large population with no mutation, migration, emigration or selection.',
);
const LOGISTIC = [
  openstax2(
    'Biology 2e, 45.3 Environmental Limits to Population Growth',
    'biology-2e/pages/45-3-environmental-limits-to-population-growth',
    'The logistic equation is dN/dT = r_max N (K \u2212 N)/K, where K is the carrying capacity, the maximum population size an environment can support.',
  ),
  openstax2(
    'Calculus Volume 2, 4.4 The Logistic Equation',
    'calculus-volume-2/pages/4-4-the-logistic-equation',
    'The logistic differential equation is dP/dt = rP(1 \u2212 P/K) with solution P(t) = P0 K e^(rt) / ((K \u2212 P0) + P0 e^(rt)); dividing through by e^(rt) gives the calculator\u2019s form K / (1 + ((K \u2212 P0)/P0) e^(\u2212rt)). The page was read to about 40,000 of 53,000 characters.',
  ),
];

const CHEMISTRY_AND_BIOLOGY: [string, Reference[]][] = [
  ['molarity-calculator', [MOLARITY, MOLE]],
  ['dilution-calculator', [MOLARITY]],
  ['molar-mass-calculator', [MOLE]],
  ['grams-to-moles-calculator', [MOLE]],
  ['ph-calculator', [PH_POH]],
  ['henderson-hasselbalch-calculator', [BUFFERS]],
  ['gibbs-free-energy-calculator', [FREE_ENERGY]],
  ['half-life-calculator', [DECAY, FIRST_ORDER]],
  ['percent-yield-calculator', [YIELDS]],
  ['titration-calculator', [TITRATION]],
  ['chemical-equation-balancer', [BALANCING]],
  ['ideal-gas-law-calculator', [IDEAL_GAS, GAS_CONSTANT]],
  ['hardy-weinberg-equilibrium-calculator', [HARDY_WEINBERG]],
  ['logistic-growth-calculator', LOGISTIC],
];

// ---------------------------------------------------------------------------------------------------------------
// Everyday maths, dates, school and the rest of statistics (read 2026-12-19 UTC)
// ---------------------------------------------------------------------------------------------------------------

const UMD_GPA = external(
  'GPA Calculation',
  'University of Maryland, Office of the University Registrar',
  'https://registrar.umd.edu/grades-records/grades/gpa-calculation',
  'Quality points are the attempted credits times the quality points for the grade earned, and GPA is total quality points divided by total attempted credits (worked example: 29.3 over 13 credits is 2.253). Point values for each grade differ between schools; this page is one school\u2019s scale.',
);
const USNO_LEAP = external(
  'Introduction to Calendars',
  'U.S. Naval Observatory, Astronomical Applications Department',
  'https://aa.usno.navy.mil/faq/calendars',
  'In the Gregorian calendar every year exactly divisible by four is a leap year, except years exactly divisible by 100, and those centurial years are leap years if exactly divisible by 400.',
);
const MICHELIN_TIRE = external(
  'How to Read Tire Markings and Sidewall Codes',
  'Michelin USA',
  'https://www.michelinman.com/auto/auto-tips-and-advice/tires-101/tire-markings-explained',
  'In a size such as 205/55 the first number is the nominal section width in millimetres, the aspect ratio is the sidewall height as a percentage of the width, and the rim diameter is in inches. The overall-diameter formula itself is not printed on this page.',
);
const INCH_EXACT = b8('The inch is 2.54 E-02 m, printed in boldface, which the page marks as exact, so a rim diameter in inches converts at 25.4 mm per inch.');
const W3C_ASPECT = external(
  'Media Queries Level 3',
  'W3C (CSS Working Group)',
  'https://www.w3.org/TR/mediaqueries-3/',
  'The aspect ratio is defined as the ratio of the width to the height, and a screen of 1280 \u00d7 720 pixels is commonly referred to as 16:9. Reducing a pixel size by the greatest common divisor is not described on this page.',
);
const SLOPE = openstax2(
  'Elementary Algebra 2e, 4.4 Understand Slope of a Line',
  'elementary-algebra-2e/pages/4-4-understand-slope-of-a-line',
  'The slope of a line is the ratio of the rise to the run, and the slope formula between two points is m = (y2 \u2212 y1)/(x2 \u2212 x1). The page was read to about 40,000 of 75,000 characters.',
);
const DISTANCE = openstax2(
  'Algebra and Trigonometry, 2.1 The Rectangular Coordinate Systems and Graphs',
  'algebra-and-trigonometry/pages/2-1-the-rectangular-coordinate-systems-and-graphs',
  'The distance between two points is d = \u221a((x2 \u2212 x1)\u00b2 + (y2 \u2212 y1)\u00b2), derived from the Pythagorean theorem. The page was read to about 40,000 of 55,000 characters.',
);
const PERCENT_ERROR = [
  openstax2(
    'Contemporary Mathematics, 6.1 Understanding Percent',
    'contemporary-mathematics/pages/6-1-understanding-percent',
    'Percent error is the percent by which the value obtained in an experiment differs from the expected value, printed as %E = |O \u2212 E| / E (given in the preamble to an exercise, not in the body text).',
  ),
  openstax2(
    'Calculus Volume 1, 4.2 Linear Approximations and Differentials',
    'calculus-volume-1/pages/4-2-linear-approximations-and-differentials',
    'The relative error is \u0394q/q, where q is the actual value, and the percentage error is the relative error expressed as a percentage.',
  ),
];
const MODULO = openstax2(
  'Contemporary Mathematics, 3.7 Clock Arithmetic',
  'contemporary-mathematics/pages/3-7-clock-arithmetic',
  'n modulo 12, written (n mod 12), is the remainder when n is divided by 12; for example 34 modulo 12 is 10. The page covers clock arithmetic only, so the sign of a negative dividend is not addressed.',
);
const ODDS = openstax2(
  'Contemporary Mathematics, 7.7 What Are the Odds?',
  'contemporary-mathematics/pages/7-7-what-are-the-odds',
  'The odds for an event E are P(E) : (1 \u2212 P(E)) and the odds against are (1 \u2212 P(E)) : P(E); if the odds in favor are A:B then P(E) = A/(A+B).',
);
const CONFIDENCE = openstax2(
  'Introductory Statistics 2e, 8.1 A Single Population Mean using the Normal Distribution',
  'introductory-statistics-2e/pages/8-1-a-single-population-mean-using-the-normal-distribution',
  'With a known population standard deviation the error bound is EBM = z(\u03b1/2) \u00d7 \u03c3/\u221an and the interval is the sample mean \u00b1 that error bound. Intervals that use the t distribution are not on this page.',
);
const P_VALUE = openstax2(
  'Introductory Statistics 2e, 9.4 Rare Events, the Sample, Decision and Conclusion',
  'introductory-statistics-2e/pages/9-4-rare-events-the-sample-decision-and-conclusion',
  'The p-value is the probability that, if the null hypothesis is true, another random sample is as extreme or more extreme than the observed one; reject H0 if \u03b1 > p-value and do not reject if \u03b1 \u2264 p-value.',
);

const EVERYDAY: [string, Reference[]][] = [
  ['gpa-calculator', [UMD_GPA]],
  ['date-difference-calculator', [USNO_LEAP]],
  ['add-days-to-date-calculator', [USNO_LEAP]],
  ['tire-size-calculator', [MICHELIN_TIRE, INCH_EXACT]],
  ['aspect-ratio-calculator', [W3C_ASPECT]],
  ['slope-calculator', [SLOPE]],
  ['distance-between-two-points-calculator', [DISTANCE]],
  ['percent-error-calculator', PERCENT_ERROR],
  ['modulo-calculator', [MODULO]],
  ['odds-calculator', [ODDS]],
  ['confidence-interval-calculator', [CONFIDENCE]],
  ['p-value-calculator', [P_VALUE]],
  ['time-calculator', [DAY]],
  ['time-to-decimal-calculator', [DAY]],
  ['hours-calculator', [DAY]],
  ['time-duration-calculator', [DAY]],
];

// ---------------------------------------------------------------------------------------------------------------
// Business arithmetic and basic physics (OpenStax, read 2026-12-19 UTC)
// ---------------------------------------------------------------------------------------------------------------

const DISCOUNT_MARKUP = openstax2(
  'Contemporary Mathematics, 6.2 Discounts, Markups, and Sales Tax',
  'contemporary-mathematics/pages/6-2-discounts-markups-and-sales-tax',
  'Discount = percent discount \u00d7 original price, so sale price = original price \u00d7 (1 \u2212 percent discount); retail price = cost + percent markup \u00d7 cost = cost \u00d7 (1 + percent markup), with percents as decimals. Stacking a second discount is not described on this page. The page was read to about 40,000 of 56,900 characters.',
);
const ROI = openstax2(
  'Contemporary Mathematics, 6.7 Investments',
  'contemporary-mathematics/pages/6-7-investments',
  'Return on investment is ROI = (FV \u2212 P)/P, with P the initial value and FV the value at the end, and it does not take into account how long the investment took. The annualised form the calculator also shows is not on this page. The page was read to about 40,000 of 66,600 characters.',
);
const PROFIT_MARGIN = [
  openstax2(
    'Principles of Finance, 6.6 Profitability Ratios and the DuPont Method',
    'principles-finance/pages/6-6-profitability-ratios-and-the-dupont-method',
    'Profit margin = net income / net sales (example: $35,000 / $120,000 = 0.29, or 29%), the profit returned for every dollar of sales.',
  ),
  openstax2(
    'Introduction to Business, 14.7 Analyzing Financial Statements',
    'introduction-business/pages/14-7-analyzing-financial-statements',
    'The ratio of net profit to net sales is the net profit margin, also called return on sales (example: $32,175 / $270,500 = 11.9%). A gross profit margin is not on this page.',
  ),
];
const UNIT_PRICE = openstax2(
  'Prealgebra 2e, 5.6 Ratios and Rate',
  'prealgebra-2e/pages/5-6-ratios-and-rate',
  'To find the unit price, divide the total price by the number of items; the better buy is the item with the lower unit price.',
);
const PERSONAL_BUDGET = openstax2(
  'Contemporary Mathematics, 6.5 Making a Personal Budget',
  'contemporary-mathematics/pages/6-5-making-a-personal-budget',
  'A worked example takes $18 an hour for 40 hours a week and 52 weeks a year toward an annual income, and a note warns that monthly take-home pay is not just the hourly rate times 174 hours. The page gives no general conversion formula and its figures are after tax.',
);
const ESCAPE_VELOCITY = openstax2(
  'University Physics Volume 1, 13.3 Gravitational Potential Energy and Total Energy',
  'university-physics-volume-1/pages/13-3-gravitational-potential-energy-and-total-energy',
  'Setting the total energy to zero gives the escape velocity v_esc = \u221a(2GM/R) (Equation 13.6), the same for any mass. The circular orbital speed \u221a(GM/r) is not read from this page.',
);
const DENSITY_PRESSURE = openstax2(
  'University Physics Volume 1, 14.1 Fluids, Density, and Pressure',
  'university-physics-volume-1/pages/14-1-fluids-density-and-pressure',
  'Density is \u03c1 = m/V (mass over volume) and pressure is p = F/A, the normal force per unit area. The page was read to about 40,000 of 49,800 characters.',
);
const FRICTION = openstax2(
  'University Physics Volume 1, 6.2 Friction',
  'university-physics-volume-1/pages/6-2-friction',
  'Kinetic friction is f_k = \u03bc_k N, with \u03bc_k the coefficient of kinetic friction. The braking-distance form v\u00b2/(2\u03bcg) is worked from this with the kinetic energy, not printed on this page.',
);
const AVERAGE_SPEED = openstax2(
  'University Physics Volume 1, 3.2 Instantaneous Velocity and Speed',
  'university-physics-volume-1/pages/3-2-instantaneous-velocity-and-speed',
  'Average speed is the total distance traveled divided by the elapsed time (Equation 3.5).',
);
const WAVE_SPEED = openstax2(
  'University Physics Volume 1, 16.1 Traveling Waves',
  'university-physics-volume-1/pages/16-1-traveling-waves',
  'The wave speed is v = \u03bb/T = \u03bbf, a relationship that holds for all types of waves, so \u03bb = v/f.',
);
const MILE = b8('The statute mile is 1.609 344 E+03 m, printed in boldface, which the page marks as exact, so one mile is exactly 1.609344 km.');

const BUSINESS_AND_MOTION: [string, Reference[]][] = [
  ['discount-calculator', [DISCOUNT_MARKUP]],
  ['markup-calculator', [DISCOUNT_MARKUP]],
  ['roi-calculator', [ROI]],
  ['profit-margin-calculator', PROFIT_MARGIN],
  ['unit-price-calculator', [UNIT_PRICE]],
  ['salary-calculator', [PERSONAL_BUDGET]],
  ['hourly-to-salary-calculator', [PERSONAL_BUDGET]],
  ['escape-velocity-calculator', [ESCAPE_VELOCITY, NEWTON_G]],
  ['density-calculator', [DENSITY_PRESSURE]],
  ['pressure-calculator', [DENSITY_PRESSURE]],
  ['stopping-distance-calculator', [FRICTION, KINETIC_ENERGY, GRAVITY]],
  ['average-speed-calculator', [AVERAGE_SPEED, MILE]],
  ['speed-distance-time-calculator', [AVERAGE_SPEED, MILE]],
  ['wavelength-calculator', [WAVE_SPEED, LIGHT_SPEED]],
];

// ---------------------------------------------------------------------------------------------------------------
// Land, lawn, pets, food footprint and electricity (read 2026-12-19 UTC)
// ---------------------------------------------------------------------------------------------------------------

const NIST_ACRE = external(
  'U.S. Survey Foot: Revised Unit Conversion Factors',
  NIST,
  'https://www.nist.gov/pml/us-surveyfoot/revised-unit-conversion-factors',
  'The acre is 43,560 ft\u00b2 = 10 ch\u00b2 = 160 rd\u00b2, which is exactly 4046.856 422 4 m\u00b2 with the international foot; the U.S. survey-foot acre is 4046.872 609 874 m\u00b2 (approximate). The calculator uses the international acre. The hectare and the square mile are not on this page.',
);
const UMD_LAWN = external(
  'Starting a New Lawn',
  'University of Maryland Extension',
  'https://extension.umd.edu/resource/starting-new-lawn',
  'Seeding rates per 1,000 square feet of soil surface: tall fescue 6 to 8 pounds and Kentucky bluegrass 2 to 3 pounds. Rates for other grasses and the halved overseeding rate are not on this page.',
);
const MERCK_GESTATION = external(
  'Approximate Gestation Periods',
  'Merck Veterinary Manual',
  'https://www.merckvetmanual.com/multimedia/table/approximate-gestation-periods',
  'Gestation is 62\u201364 days for the dog counted from ovulation and 58\u201372 days from breeding at an unknown stage of oestrus, and 65 days for the cat.',
);
const MERCK_WHELPING = external(
  'Whelping and Queening in Bitches and Queens',
  'Merck Veterinary Manual (Davidson AP)',
  'https://www.merckvetmanual.com/management-and-nutrition/management-of-reproduction-dogs-and-cats/whelping-and-queening-in-bitches-and-queens',
  'The queen delivers 64\u201366 days from the LH surge triggered by mating, and a bitch 58\u201372 days from the first breeding; the page warns breeding dates do not predict whelping dates closely, so any due date is an estimate.',
);
const OWID_FOOD = external(
  'Greenhouse gas emissions per kilogram of food product',
  'Our World in Data (Poore and Nemecek, 2018, Science)',
  'https://ourworldindata.org/grapher/ghg-per-kg-poore',
  'Global average greenhouse gas emissions per kilogram of food product, in kg CO\u2082-equivalents per kg, weighting non-CO\u2082 gases by 100-year warming, from about 38,700 farms in 119 countries and 40 products (data year 2010, updated 2019). The individual product factors the calculator uses were not read from this page.',
);
const EIA_PRICE = external(
  'Factors affecting electricity prices',
  'U.S. Energy Information Administration',
  'https://www.eia.gov/energyexplained/electricity/prices-and-factors-affecting-prices.php',
  'In 2025 the U.S. annual average residential price of electricity was 17.30 cents per kWh and the all-customer average about 13.63 cents (preliminary data). That is only a benchmark for the price the visitor types; the kWh arithmetic itself is not on this page.',
);

const LAND_AND_PETS: [string, Reference[]][] = [
  ['acres-to-hectares', [NIST_ACRE]],
  ['hectares-to-acres', [NIST_ACRE]],
  ['acres-to-sq-feet', [NIST_ACRE]],
  ['sq-miles-to-acres', [NIST_ACRE]],
  ['area-converter', [NIST_ACRE]],
  ['grass-seed-calculator', [UMD_LAWN]],
  ['dog-pregnancy-calculator', [MERCK_GESTATION, MERCK_WHELPING]],
  ['cat-pregnancy-calculator', [MERCK_GESTATION, MERCK_WHELPING]],
  ['meat-footprint-calculator', [OWID_FOOD]],
  ['vegan-footprint-calculator', [OWID_FOOD]],
  ['electricity-cost-calculator', [EIA_PRICE]],
];

// ---------------------------------------------------------------------------------------------------------------
// Garden, lab, kitchen, building and electrical (read 2026-12-19 UTC). Pages that refused the fetch tool (USDA FSIS,
// NEB, ACOG, USGS, HUD) are not cited.
// ---------------------------------------------------------------------------------------------------------------

const FAO_SVP = external(
  'Chapter 3 - Meteorological data (FAO Irrigation and Drainage Paper 56)',
  'Food and Agriculture Organization of the United Nations',
  'https://www.fao.org/4/x0490e/x0490e07.htm',
  'The worked example prints saturation vapour pressure as e\u00b0(T) = 0.6108 exp[17.27 T/(T + 237.3)] (kPa, T in \u00b0C), and the vapour pressure deficit is the difference between the saturation and the actual vapour pressure. The page was read to about 40,000 of 80,400 characters; the leaf-temperature form the calculator uses is not described there.',
);
const MERCK_RER = external(
  'Nutritional Requirements of Small Animals',
  'Merck Veterinary Manual',
  'https://www.merckvetmanual.com/management-and-nutrition/nutrition-small-animals/nutritional-requirements-of-small-animals',
  'The resting energy requirement is RER = 70 \u00d7 (body weight in kg)^0.75 for any body weight, and maintenance needs are a multiple of it (adult dogs 1.6 neutered or 1.8 intact, puppies under 4 months 3, adult cats 1.2 neutered or 1.4 intact, kittens 2.5). Any animal may need about 30% more or less.',
);
const ISU_DLI = external(
  'How to Determine How Much Supplemental Light to Provide for Indoor Plants',
  'Iowa State University Extension and Outreach, Yard and Garden',
  'https://yardandgarden.extension.iastate.edu/how-to/how-determine-how-much-supplemental-light-provide-indoor-plants',
  'Daily light integral is DLI = PPFD \u00d7 hours of light \u00d7 0.0036 (mol per square metre per day, PPFD in \u00b5mol per square metre per second).',
);
const OSU_BUSHELS = external(
  'Bushels, Test Weights, and Calculations',
  'Ohio State University, College of Food, Agricultural, and Environmental Sciences',
  'https://cfaes.osu.edu/fact-sheet/bushels-test-weights-and-calculations',
  'Standard bushel weights in pounds: corn 56, soybeans 60, wheat 60, rye 56, barley 48 and oats 32. Actual test weights vary with grade and moisture, so these are trade conventions, not measurements.',
);
const THERMO_ANNEALING = external(
  'PCR Cycling Parameters\u2014Six Key Considerations for Success',
  'Thermo Fisher Scientific',
  'https://www.thermofisher.com/us/en/home/life-science/cloning/cloning-learning-center/invitrogen-school-of-molecular-biology/pcr-education/pcr-reagents-enzymes/pcr-cycling-considerations.html',
  'A general rule of thumb is to begin with an annealing temperature 3\u20135 \u00b0C lower than the lowest Tm of the primers, and the simplest Tm estimate is 4(G + C) + 2(A + T). The calculator\u2019s 64.9 + 41 \u00d7 (G+C \u2212 16.4)/N form is not on this page.',
);
const CORNELL_PRIMER = external(
  'Sanger Sequencing: primer design',
  'Cornell Institute of Biotechnology, Cornell University',
  'https://www.biotech.cornell.edu/core-facilities-brc/facilities/genomics-facility/qc-troubleshooting/sanger-sequencing-primer-design',
  'The page prints Td = 2(A + T) + 4(G + C) (noting it is really a dissociation temperature) and a length-based Tm = 60 + 41(G + C)/L \u2212 500/L; the 64.9 + 41 \u00d7 (G+C \u2212 16.4)/N form is not on this page.',
);
const OPENSTAX_MENDEL = openstax2(
  'Biology 2e, 12.3 Laws of Inheritance',
  'biology-2e/pages/12-3-laws-of-inheritance',
  'The Punnett square predicts offspring from parents of known genotypes, independent allele sorting lets the product rule combine probabilities, and the cross supports the 3:1 phenotype ratio. The 1:2:1 genotype ratio is not stated on the page.',
);
const OPENSTAX_CODE = openstax2(
  'Biology 2e, 15.1 The Genetic Code',
  'biology-2e/pages/15-1-the-genetic-code',
  'Each amino acid is defined by a three-nucleotide codon, AUG is the start codon and also codes for methionine, and three of the 64 codons terminate protein synthesis. Base-by-base complementarity of mRNA to the template strand is not spelled out on the page.',
);
const LIBRETEXTS_DIVERSITY = external(
  'Introduction, Simpson\u2019s Index and Shannon-Weiner Index',
  'Statistics LibreTexts (Kiernan D, Natural Resources Biometrics)',
  'https://stats.libretexts.org/Bookshelves/Applied_Statistics/Natural_Resources_Biometrics_(Kiernan)/10:_Quantitative_Measures_of_Diversity_Site_Similarity_and_Habitat_Suitability/10.01:_Introduction__Simpsons_Index_and_Shannon-Weiner_Index',
  'The Shannon index is H\u2019 = \u2212\u03a3 pi ln(pi), it equals ln R when all R species are equally common, and Simpson\u2019s D = \u03a3 pi\u00b2. The evenness formula J = H\u2019/ln S and the 1 \u2212 \u03a3 pi\u00b2 form are not printed on this page.',
);
const CLEMSON_TURKEY = external(
  'How to Cook Turkey (HGIC 3560)',
  'Clemson University Cooperative Extension, Home & Garden Information Center',
  'https://hgic.clemson.edu/factsheet/how-to-cook-turkey/',
  'A frozen turkey takes about 24 hours for every 4 to 5 pounds to thaw in the refrigerator and about 30 minutes per pound in cold water; unstuffed roasting at 325 \u00b0F takes 2\u00be\u20133 hours for 8\u201312 lb, 3\u20133\u00be for 12\u201314 lb, 3\u00be\u20134\u00bc for 14\u201318 lb, 4\u00bc\u20134\u00bd for 18\u201320 lb and 4\u00bd\u20135 for 20\u201324 lb (page updated 2009).',
);
const BJCP_ATTENUATION = external(
  'Yeast and Fermentation (Beer Exam Study Guide)',
  'Beer Judge Certification Program',
  'https://www.bjcp.org/exam-certification/program/studying/beer-exam-study-guide/yeast-and-fermentation/',
  'Apparent attenuation is a percentage whose numerator is the difference between original and final gravity and whose denominator is the original gravity. The alcohol-by-volume factor of 131.25 was not confirmed from a page that was read.',
);
const EPA_TREE = external(
  'Greenhouse Gas Equivalencies Calculator - Calculations and References',
  'U.S. Environmental Protection Agency',
  'https://www.epa.gov/energy/greenhouse-gas-equivalencies-calculator-calculations-and-references',
  'EPA\u2019s factor for an urban tree is 0.060 metric ton of CO\u2082 per tree planted per year, from trees allowed to grow for 10 years. The calculator\u2019s own per-tree input is the visitor\u2019s; this is only the EPA benchmark. The page was read to about 40,000 of 69,900 characters.',
);
const PREALGEBRA_TIP = openstax2(
  'Prealgebra 2e, 6.2 Solve General Applications of Percent',
  'prealgebra-2e/pages/6-2-solve-general-applications-of-percent',
  'The amount of a tip is the percent times the bill (20% of $80 is 0.20 \u00d7 80 = $16).',
);
const WEIGHTED_MEAN = openstax2(
  'Principles of Finance 2e, 13.1 Measures of Center',
  'principles-finance-2e/pages/13-1-measures-of-center',
  'The weighted mean is the sum of each value times its weight divided by the sum of the weights.',
);
const CORNELL_VOLUME = external(
  'Compost Use Estimator',
  'Cornell Waste Management Institute',
  'https://compost.css.cornell.edu/market-label/guidelines/formula.htm',
  'Volume required in cubic yards = area (sq. ft.) \u00d7 depth (inches) \u00d7 0.0031, the same as dividing cubic feet by 27 (1/324 = 0.0031). It is a compost guide, so bag counts, waste and material weights are not on it.',
);

const GARDEN_LAB_KITCHEN: [string, Reference[]][] = [
  ['vpd-calculator', [FAO_SVP]],
  ['dog-food-calculator', [MERCK_RER]],
  ['daily-light-integral-calculator', [ISU_DLI]],
  ['grain-conversion-calculator', [OSU_BUSHELS]],
  ['annealing-temperature-calculator', [THERMO_ANNEALING, CORNELL_PRIMER]],
  ['punnett-square-calculator', [OPENSTAX_MENDEL]],
  ['dna-to-mrna-calculator', [OPENSTAX_CODE]],
  ['shannon-diversity-index-calculator', [LIBRETEXTS_DIVERSITY]],
  ['turkey-thawing-calculator', [CLEMSON_TURKEY]],
  ['turkey-cooking-time-calculator', [CLEMSON_TURKEY]],
  ['abv-calculator', [BJCP_ATTENUATION]],
  ['tree-benefits-calculator', [EPA_TREE]],
  ['tip-calculator', [PREALGEBRA_TIP]],
  ['split-bill-calculator', [PREALGEBRA_TIP]],
  ['final-grade-calculator', [WEIGHTED_MEAN]],
  ['mulch-calculator', [CORNELL_VOLUME]],
  ['raised-bed-soil-calculator', [CORNELL_VOLUME]],
  ['concrete-calculator', [CORNELL_VOLUME]],
  ['gravel-calculator', [CORNELL_VOLUME]],
  ['cubic-yards-calculator', [CORNELL_VOLUME]],
  ['square-footage-calculator', [RECTANGLES]],
  ['wall-square-footage-calculator', [RECTANGLES]],
  ['tile-calculator', [RECTANGLES]],
  ['watts-to-amps-calculator', [ELECTRIC_POWER]],
  ['led-resistor-calculator', [OHMS_LAW, ELECTRIC_POWER]],
  ['running-pace-calculator', [MILE]],
];

// ---------------------------------------------------------------------------------------------------------------
// Heat, bases, due dates, plant spacing and sod (read 2026-12-19 UTC)
// ---------------------------------------------------------------------------------------------------------------

const SPECIFIC_HEAT = openstax2(
  'University Physics Volume 2, 1.4 Heat Transfer, Specific Heat, and Calorimetry',
  'university-physics-volume-2/pages/1-4-heat-transfer-specific-heat-and-calorimetry',
  'Heat transfer is Q = mc\u0394T (equation 1.5), and Table 1.3 gives the specific heat of water at 15.0 \u00b0C as 4186 J/(kg\u00b7\u00b0C). A heater\u2019s power and efficiency are not on this page.',
);
const BASE_SYSTEMS = openstax2(
  'Contemporary Mathematics, 4.3 Converting with Base Systems',
  'contemporary-mathematics/pages/4-3-converting-with-base-systems',
  'In base 2 the place values are powers of 2 (1011 in base 2 is 1\u00d78 + 0\u00d74 + 1\u00d72 + 1\u00d71 = 11), and a base 10 number is converted to base 2 by repeated division by 2, writing the remainders in reverse order (100 is 1100100 in base 2).',
);
const STATPEARLS_DATING = external(
  'Pregnancy Dating (Archived)',
  'StatPearls Publishing, NCBI Bookshelf (Morgan JA, Cooper DB; last update September 2022)',
  'https://www.ncbi.nlm.nih.gov/sites/books/NBK442018/',
  'Add 7 days and 9 months to the last menstrual period, equivalent to 280 days, to estimate the date of delivery; the method assumes a regular 28-day cycle with ovulation on day 14. The page is marked archived for historical reference, and the ultrasound correction rules are not used by the calculator.',
);
const UGA_SPACING = external(
  'Conversion Tables, Formulas and Suggested Guidelines for Horticultural Use (Bulletin 931)',
  'University of Georgia Cooperative Extension (Pennisi BV)',
  'https://fieldreport.caes.uga.edu/publications/B931/',
  'Table 31 gives plants per 100 ft\u00b2 for square and triangular spacing: at 4 in, 900 square against 1,039 triangular, with the row distance 0.866 times the spacing (the page prints 0.886, but its own 3.46 in and 1,039 plants match 0.866). Rounding the count down is the calculator\u2019s choice.',
);
const MSU_SOD = external(
  'Sod Installation and Maintenance',
  'Mississippi State University Extension Service (McCurdy J, Stewart B)',
  'https://accessibility.extension.msstate.edu/publications/sod-installation-and-maintenance',
  'Work out the square feet needed and buy approximately 5 percent more sod than you think you will need; a pallet typically contains 450 to 500 square feet, and one square yard is 9 square feet.',
);

const HEAT_BASES_AND_SPACING: [string, Reference[]][] = [
  ['time-to-heat-water-calculator', [SPECIFIC_HEAT]],
  ['binary-converter', [BASE_SYSTEMS]],
  ['pregnancy-due-date-calculator', [STATPEARLS_DATING]],
  ['plant-spacing-calculator', [UGA_SPACING]],
  ['sod-calculator', [MSU_SOD]],
];

// ---------------------------------------------------------------------------------------------------------------
// Baking, fertiliser, engines and trees (read 2026-12-19 UTC)
// ---------------------------------------------------------------------------------------------------------------

const KAF_YEAST = external(
  'Yeast',
  'King Arthur Baking Company',
  'https://www.kingarthurbaking.com/pro/reference/yeast',
  'To convert from fresh yeast, multiply the fresh quantity by 0.4 for active dry yeast or by 0.33 for instant dry yeast (so fresh is 2.5 times active dry, as the calculator uses). The 0.75 instant-to-active-dry factor is not on this page, and its factors imply about 0.83.',
);
const KAF_BAKERS = external(
  'Baker\u2019s Percentage',
  'King Arthur Baking Company',
  'https://www.kingarthurbaking.com/pro/reference/bakers-percentage',
  'Each ingredient is expressed as a percentage of the flour weight, flour is always 100%, and the percentage is the ingredient weight divided by the flour weight times 100 (33 \u00f7 50 \u00d7 100 = 66%).',
);
const KAF_WEIGHTS = external(
  'Ingredient Weight Chart',
  'King Arthur Baking Company',
  'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
  'One cup of all-purpose flour is 120 g, packed brown sugar 213 g, and a half cup (8 tablespoons) of butter 113 g. The other ingredients in the calculator\u2019s table (granulated and powdered sugar, honey, water, milk, oil) were beyond the part of the page that was read.',
);
const ILLINOIS_FERTILIZER = external(
  'Fertilizing Your Lawn',
  'Illinois Extension, University of Illinois',
  'https://extension.illinois.edu/lawns/fertilizing-your-lawn',
  'Divide the nitrogen rate wanted by the percent nitrogen in the bag (as a decimal), multiply by the lawn area in square feet and divide by 1,000 (1 lb \u00f7 0.15 = 6.7 lb per 1,000 sq ft; 47 lb for 7,000 sq ft).',
);
const ROTATIONAL_POWER = openstax2(
  'University Physics Volume 1, 10.8 Work and Power for Rotational Motion',
  'university-physics-volume-1/pages/10-8-work-and-power-for-rotational-motion',
  'The instantaneous power is the rate of doing work, P = \u03c4\u03c9 (equation 10.31), with \u03c4 the torque and \u03c9 the angular velocity.',
);
const PURDUE_TREE = external(
  'How Old Is My Tree?',
  'Purdue Landscape Report, Purdue University (Purcell L)',
  'https://purduelandscapereport.org/article/how-old-is-my-tree/',
  'Estimate age by multiplying the diameter at breast height by a growth factor set by species (a 22 in white oak with factor 5.0 is about 110 years). The factor chart on the page is an image and could not be read, so the calculator\u2019s species factors are not confirmed by this source.',
);

const BAKING_AND_ENGINES: [string, Reference[]][] = [
  ['yeast-converter-calculator', [KAF_YEAST]],
  ['bakers-percentage-calculator', [KAF_BAKERS]],
  ['pizza-dough-calculator', [KAF_BAKERS]],
  ['sourdough-calculator', [KAF_BAKERS]],
  ['grams-to-cups-calculator', [KAF_WEIGHTS]],
  ['fertilizer-calculator', [ILLINOIS_FERTILIZER]],
  ['engine-power-calculator', [ROTATIONAL_POWER, POWER_AS_RATE]],
  ['tree-age-calculator', [PURDUE_TREE]],
];

// ---------------------------------------------------------------------------------------------------------------
// Batch 6: planets, lab, kitchen, battery, solar, gears, flights (read 2026-12-19 UTC)
// ---------------------------------------------------------------------------------------------------------------

const JPL_GRAVITY = external(
  'Planetary Physical Parameters',
  'NASA Jet Propulsion Laboratory, Solar System Dynamics',
  'https://ssd.jpl.nasa.gov/planets/phys_par.html',
  'Equatorial surface gravity (m/s\u00b2) is 3.71 for Mars and 24.79 for Jupiter, the figures the calculator uses. The page does not say Jupiter\u2019s value is taken at the 1-bar level, and NASA\u2019s Goddard Jupiter fact sheet lists other values at 1 bar (25.92 mean, 23.12 equatorial), so the \u201c1-bar level\u201d wording on the calculator is not confirmed. The page does not state W = mg.',
);
const MOON_FACT = external(
  'Moon Fact Sheet',
  'NASA Goddard Space Flight Center, NSSDCA',
  'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html',
  'The Moon\u2019s surface gravity is 1.62 m/s\u00b2 (0.165 of Earth\u2019s), last updated 11 January 2024.',
);
const OPENSTAX_BOILING = openstax2(
  'Chemistry: Atoms First 2e, 10.3 Phase Transitions',
  'chemistry-atoms-first-2e/pages/10-3-phase-transitions',
  'A liquid reaches its boiling point when its vapor pressure equals the external pressure, so the vapor-pressure curve shows how the boiling point depends on surrounding pressure; at Leadville, Colorado (10,200 ft, about 68 kPa) water boils at about 90 \u00b0C. The pressure-altitude formula and the Antoine constants the calculator uses are not on this page.',
);
const PROMEGA_DNA = external(
  'How do I determine the concentration, yield and purity of a DNA sample?',
  'Promega Corporation',
  'https://www.promega.com/resources/pubhub/enotes/how-do-i-determine-the-concentration-yield-and-purity-of-a-dna-sample/',
  'An A260 of 1.0 corresponds to 50 \u00b5g/mL of pure double-stranded DNA (the same as 50 ng/\u00b5L), total yield is the concentration times the final sample volume, and good-quality DNA has an A260/A280 ratio of 1.7\u20132.0. The single-stranded DNA factor of 33 is not on this page.',
);
const THERMO_RNA = external(
  'Quantitating RNA',
  'Thermo Fisher Scientific',
  'https://www.thermofisher.com/us/en/home/references/ambion-tech-support/rna-isolation/tech-notes/quantitating-rna.html',
  'An A260 reading of 1.0 is equivalent to about 40 \u00b5g/mL of single-stranded RNA, and an A260/A280 ratio of 1.8\u20132.1 indicates highly purified RNA. The factors of 50 for double-stranded DNA and 33 for single-stranded DNA are not on this page.',
);
const WEEK = external(
  'Days of the Week',
  'Time and Date AS',
  'https://www.timeanddate.com/calendar/days/',
  'The page describes the 7-day week and lists its seven days, Monday to Sunday. The decimal factor 0.142857 is one seventh, which is arithmetic and is not printed on the page.',
);
const CENSUS_BURDEN = external(
  'Nearly Half of Renter Households Are Cost-Burdened, Proportions Differ by Race',
  'U.S. Census Bureau',
  'https://www.census.gov/newsroom/press-releases/2024/renter-households-cost-burdened-race.html',
  'Households are considered cost-burdened when they spend more than 30% of their income on housing (the page was released on 12 September 2024), which is the 30% share the calculator starts from. The \u201c40 times monthly rent\u201d rule is not on this page.',
);
const PURDUE_RICE = external(
  'All About Cooking Rice',
  'Purdue Extension',
  'https://extension.purdue.edu/news/county/putnam/2023/09/all-about-cooking-rice.html',
  'Liquid per cup of uncooked rice is 1\u00be to 2 cups for long grain, 1\u00bd cups for medium and short grain, and 2 to 2\u00bd cups for brown, and 1 cup of uncooked rice gives about 3 cups cooked. Jasmine, basmati and sushi rice are not listed separately.',
);
const OSU_BROWN_RICE = external(
  'Stovetop Brown Rice',
  'Oregon State University Extension Service',
  'https://extension.oregonstate.edu/imported-publication/stovetop-brown-rice',
  'The recipe uses 2\u00bc cups of water for 1 cup of brown rice and makes 3 cups (February 2022), the 2.25 ratio the calculator uses for brown rice.',
);
const OSU_EGGS = external(
  'Perfect Hard-Cooked Eggs',
  'Oregon State University Extension Service',
  'https://extension.oregonstate.edu/imported-publication/perfect-hard-cooked-eggs',
  'Time depends on egg size: 9 minutes for medium, 12 for large and 15 for extra large, so bigger eggs need longer (June 2020). This is the cover-and-stand method for hard-cooked eggs; the calculator\u2019s boil times for soft, jammy and medium eggs, and its room-temperature adjustment, are not on this page.',
);
const SDSU_DONENESS = external(
  'Is it Done Yet? How to Determine Meat is Cooked Properly',
  'South Dakota State University Extension',
  'https://extension.sdstate.edu/it-done-yet-how-determine-meat-cooked-properly',
  'Doneness is judged by internal temperature: medium rare 145\u00b0F, medium 160\u00b0F, medium well 175\u00b0F, well done 180\u00b0F (updated 31 October 2023). The calculator\u2019s minutes per inch of thickness are not on this page, so check the steak with a thermometer.',
);
const UMAINE_AIR_FRYER = external(
  'Air Fryer 101',
  'University of Maine Cooperative Extension',
  'https://extension.umaine.edu/food-health/2026/05/07/air-fryer-101/',
  'To convert an oven recipe, decrease the temperature by 25\u201350\u00b0F and cut the cooking time by about 20\u201350%. The calculator uses the mildest end of both ranges (25\u00b0F and 20%).',
);
const NCSU_AIR_FRYER = external(
  'Do You Need an Air Fryer?',
  'North Carolina Cooperative Extension, Brunswick County Center',
  'https://brunswick.ces.ncsu.edu/2025/03/do-you-need-an-air-fryer/',
  'In general, decrease the cooking temperature by 25 to 50 degrees F and decrease the cook times by 20\u201350% (26 March 2025).',
);
const OPEN_UNI_BATTERY = external(
  'IT: Information, 4.4.2 Battery parameters',
  'The Open University (OpenLearn)',
  'https://www.open.edu/openlearn/science-maths-technology/it-information/content-section-4.4.2',
  'Capacity in amp-hours is amps multiplied by hours, and to find how long a battery supplies a given current you divide the capacity by the current (0.3 A from a 4 Ah battery lasts 13 hours 20 minutes). Usable fraction and nominal voltage are not on this page.',
);
const BATTERY_UNIVERSITY = external(
  'BU-402: What Is C-rate?',
  'Battery University (Cadex)',
  'https://www.batteryuniversity.com/article/bu-402-what-is-c-rate/',
  'A higher discharge rate gives a lower capacity reading, because internal losses turn some energy into heat (about 95 percent or less at 2C; last updated 25 October 2021). Temperature effects are not covered by this page.',
);
const PSU_SOLAR = external(
  'Grid-connected system sizing, AE 868: Commercial Solar Electric Systems',
  'Penn State, College of Earth and Mineral Sciences',
  'https://courses.ems.psu.edu/ae868/node/923',
  'Array size follows from yearly energy use and peak sun hours per day, with system losses of up to 25% added, and the number of modules is the array watts divided by the watts of each module (5,200 W of 200 W modules is 26 modules). Peak sun hours shown are for State College, Pennsylvania only.',
);
const OSU_SOLAR = external(
  'Estimating the Size of Your Solar Electric System',
  'Ohio State University Extension (Farm Energy Fact Sheet CDFS-4102)',
  'https://ohioline.osu.edu/factsheet/CDFS-4102',
  'The sizing steps multiply by 1.2 to cover system inefficiencies and divide by the size of each panel (26,880 W of 250 W panels is 107 panels). It uses a yearly rule of 1,100 kWh per kW rather than peak sun hours, and is dated 17 December 2014.',
);
const WPI_GEARS = external(
  'Power Transmission, RBE 1001 E-Book',
  'Worcester Polytechnic Institute',
  'https://users.wpi.edu/~rbe1001book/Transmissions.html',
  'Any increase in speed results in a decrease in torque and vice versa, and an odd number of gears makes the final driven gear turn opposite to the motor. The gear-ratio formula itself is an image on the page and could not be read, and efficiency is not covered.',
);
const OWID_FLIGHTS = external(
  'Which form of transport has the smallest carbon footprint?',
  'Our World in Data (Ritchie H)',
  'https://ourworldindata.org/travel-carbon-footprint',
  'Footprints are given in grams of CO2 equivalent per passenger-kilometre from UK government emission factors, and for flights they include non-CO2 effects with a multiplier of 1.9 (text figures: 246 g for a domestic flight, 154 g for a short-haul flight). The long-haul factor is in a chart image that could not be read.',
);

const BATCH_6: [string, Reference[]][] = [
  ['weight-calculator', [GRAVITY, JPL_GRAVITY, MOON_FACT]],
  ['boiling-point-at-altitude-calculator', [OPENSTAX_BOILING]],
  ['dna-concentration-calculator', [PROMEGA_DNA, THERMO_RNA]],
  ['days-to-weeks', [WEEK]],
  ['weeks-to-days', [WEEK]],
  ['rent-affordability-calculator', [CENSUS_BURDEN]],
  ['rice-to-water-ratio-calculator', [PURDUE_RICE, OSU_BROWN_RICE]],
  ['egg-boiling-calculator', [OSU_EGGS]],
  ['steak-cook-time-calculator', [SDSU_DONENESS]],
  ['air-fryer-conversion-calculator', [UMAINE_AIR_FRYER, NCSU_AIR_FRYER]],
  ['battery-life-calculator', [OPEN_UNI_BATTERY, BATTERY_UNIVERSITY]],
  ['solar-panel-calculator', [PSU_SOLAR, OSU_SOLAR]],
  ['gear-ratio-calculator', [WPI_GEARS]],
  ['flight-carbon-footprint-calculator', [OWID_FLIGHTS]],
];

// ---------------------------------------------------------------------------------------------------------------
// Batch 7: stone, soil weights, pizza, bottled water, business days, plug-in hybrids, pasta (read 2026-12-19 UTC)
// ---------------------------------------------------------------------------------------------------------------

const NIST_HB44_C = external(
  'Handbook 44 (2023), Appendix C: General Tables of Units of Measurement',
  'National Institute of Standards and Technology',
  'https://www.nist.gov/system/files/documents/2023/01/30/appc-23-HB44.pdf',
  'The British avoirdupois table reads 14 pounds = 1 stone, and 1 avoirdupois pound is 0.453 592 37 kg exactly. The product 14 \u00d7 0.45359237 = 6.35029318 kg is the calculator\u2019s arithmetic, not a figure printed on the page.',
);
const LA_COUNTY_WEIGHTS = external(
  'Converting from Volume to Weight',
  'Los Angeles County Public Works, Environmental Programs',
  'https://dpw.lacounty.gov/epd/CD/cd_attachments/Volume_to_Weight.pdf',
  'Approximate weights per cubic yard are 2,025 lb for dry soil, 2,106 lb for wet soil and 2,632.5 lb for stone or gravel, and the page states 1 ton = 2,000 lb (factors from the California Integrated Waste Management Board). They are about 1.0, 1.05 and 1.3 tons, a little below the calculator\u2019s typical densities for soil and gravel; sand, crushed stone and mulch are not listed, so check a supplier\u2019s figure for the product you buy.',
);
const USDA_PIZZA = external(
  'Pizza Consumption in the U.S., Dietary Data Brief No. 62 (What We Eat in America, NHANES 2017\u2013March 2020)',
  'USDA Agricultural Research Service, Food Surveys Research Group',
  'https://www.ars.usda.gov/ARSUserFiles/80400530/pdf/DBrief/62_Pizza_Consumption_of_US_population_1720.pdf',
  'At an eating occasion, males had four slices of pizza and females three on average (November 2024), where one slice is about one sixth of a 14-inch restaurant cheese pizza. Slices per pizza as sold, and slices per guest at a party, are the calculator\u2019s inputs and are not set by this page.',
);
const EPA_BOTTLED = external(
  'Water Health Series: Bottled Water Basics',
  'U.S. Environmental Protection Agency, Office of Water',
  'https://www.epa.gov/sites/default/files/2015-11/documents/2005_09_14_faq_fs_healthseries_bottledwater.pdf',
  'Bottled water is much more expensive, per gallon, than tap water. The page gives no prices, so the calculator\u2019s tap and bottled prices, bottle size and bottle weight are inputs rather than figures from this source.',
);
const REG_CC_BUSINESS_DAY = external(
  '12 CFR 229.2 Definitions (Regulation CC), \u201cBusiness day\u201d',
  'U.S. Federal Reserve Board, through the Electronic Code of Federal Regulations',
  'https://www.ecfr.gov/current/title-12/section-229.2',
  'A business day is a calendar day other than a Saturday or a Sunday and the listed federal holidays. The calculator counts Monday to Friday only and does not remove holidays (its own note says so), and its half-open date range is a convention this page does not set.',
);
const AFDC_PHEV = external(
  'Alternative Fuels Data Center: Plug-In Hybrid Electric Vehicles',
  'U.S. Department of Energy, Alternative Fuels Data Center',
  'https://afdc.energy.gov/vehicles/electric-basics-phev',
  'Plug-in hybrids run on electricity from the grid for about 15 to 60-plus miles in current models, and the engine takes over when the battery is mostly depleted, so fuel use depends on the distance driven between charges. The page gives no electric share, prices or miles per kWh, which are the calculator\u2019s inputs.',
);
const ISU_PASTA = external(
  'Celebrating Spaghetti',
  'Iowa State University Extension and Outreach, AnswerLine',
  'https://blogs.extension.iastate.edu/answerline/2021/12/29/celebrating-spaghetti/',
  'The USDA portion is 2 ounces (56 g) of dry pasta per person, which yields about 1 cup of cooked pasta, and a pound of pasta serves about 8 people at that portion (29 December 2021). The 2.25 cooked-weight multiplier, 140 g per cooked cup and 1 litre of water per 100 g are not on this page.',
);

const BATCH_7: [string, Reference[]][] = [
  ['stone-to-kg', [NIST_HB44_C]],
  ['stone-to-pounds', [NIST_HB44_C]],
  ['cubic-yards-to-tons-calculator', [LA_COUNTY_WEIGHTS]],
  ['pizza-party-calculator', [USDA_PIZZA]],
  ['tap-water-vs-bottled-calculator', [EPA_BOTTLED]],
  ['business-days-calculator', [REG_CC_BUSINESS_DAY]],
  ['plug-in-hybrid-economy-calculator', [AFDC_PHEV]],
  ['dry-to-cooked-pasta-calculator', [ISU_PASTA]],
];

export const COHORT2_REFERENCES: ReadonlyMap<string, Reference[]> = new Map<string, Reference[]>([
  // --- Length -------------------------------------------------------------------------------------------------
  ['mm-to-inches', [b8('The inch is 2.54 cm, printed in boldface, which the page marks as exact, so a millimetre is 1 ÷ 25.4 inch.')]],
  ['meters-to-feet', [b8('The foot is 3.048 E-01 m, printed in boldface (exact), so a metre is 1 ÷ 0.3048 foot.')]],
  ['feet-to-inches', [b8('The inch is 2.54 E-02 m and the foot 3.048 E-01 m, both printed in boldface (exact); the foot is 12 inches (0.3048 ÷ 0.0254).')]],
  ['yards-to-meters', [b8('The yard is 9.144 E-01 m, printed in boldface, which the page marks as exact.')]],
  [
    'distance-converter',
    [
      b8('Exact (boldface) metre values: inch 2.54 E-02, foot 3.048 E-01, yard 9.144 E-01, statute mile 1.609 344 E+03 and nautical mile 1.852 E+03.'),
      nistFootnotes(
        'Footnote 20: 1 nautical mile = 1852 m, adopted by the First International Extraordinary Hydrographic Conference, Monaco, 1929, as the "International nautical mile".',
      ),
    ],
  ],
  [
    'height-converter',
    [b8('The inch is 2.54 cm (boldface, exact) and the foot 3.048 E-01 m (exact), so feet and inches convert to centimetres by 30.48 and 2.54.')],
  ],
  // --- Mass ---------------------------------------------------------------------------------------------------
  ['mg-to-grams', [nistPrefixes('The prefix milli means 10⁻³ (thousandth), so a milligram is one thousandth of a gram.')]],
  [
    'grams-to-ounces',
    [
      b8('The avoirdupois ounce is 2.834 952 E+01 g to the printed digits, so a gram is about 0.035274 ounce.'),
      nistFootnotes(
        'Footnote 22: the exact conversion factor for the avoirdupois pound is 4.535 923 7 E-01 (kg); all pound units in Secs. B.8 and B.9 refer to the avoirdupois pound.',
      ),
    ],
  ],
  [
    'ounces-to-grams',
    [
      b8('The avoirdupois ounce is 2.834 952 E+01 g to the printed digits (the calculator uses 28.349523125 g).'),
      nistFootnotes(
        'Footnote 22: the exact conversion factor for the avoirdupois pound is 4.535 923 7 E-01 (kg); all pound units in Secs. B.8 and B.9 refer to the avoirdupois pound.',
      ),
    ],
  ],
  ['tonnes-to-kg', [b8('The tonne (called "metric ton" in the U.S.) is 1.0 E+03 kg, printed in boldface, which the page marks as exact.')]],
  // --- Volume (US customary) ----------------------------------------------------------------------------------
  ['ml-to-fluid-ounces', [b8('The U.S. fluid ounce is 2.957 353 E+01 mL to the printed digits, so a millilitre is about 0.033814 fluid ounce.')]],
  ['fluid-ounces-to-ml', [b8('The U.S. fluid ounce is 2.957 353 E+01 mL to the printed digits (the calculator uses 29.5735295625 mL).')]],
  ['liters-to-gallons', [b8('The U.S. liquid gallon is 3.785 412 E+00 L to the printed digits, so a litre is about 0.264172 gallon.')]],
  ['cups-to-ml', [b8('The U.S. cup is 2.365 882 E+02 mL to the printed digits (the calculator uses 236.5882365 mL).')]],
  ['quarts-to-liters', [b8('The U.S. liquid quart is 9.463 529 E-01 L to the printed digits (the calculator uses 0.946352946 L).')]],
  [
    'tablespoons-to-teaspoons',
    [
      b8(
        'The tablespoon is 1.478 676 E+01 mL and the teaspoon 4.928 922 E+00 mL, so a tablespoon is three teaspoons (3 × 4.928 922 = 14.786 766, to the printed digits).',
      ),
    ],
  ],
  [
    'cups-to-tablespoons',
    [
      b8(
        'The U.S. cup is 2.365 882 E+02 mL and the tablespoon 1.478 676 E+01 mL, so a cup is sixteen tablespoons (16 × 14.786 76 = 236.588 mL, to the printed digits).',
      ),
    ],
  ],
  // --- Area ---------------------------------------------------------------------------------------------------
  ['sq-meters-to-sq-feet', [b8('The square foot is 9.290 304 E-02 m², printed in boldface, which the page marks as exact.')]],
  ['sq-feet-to-sq-meters', [b8('The square foot is 9.290 304 E-02 m², printed in boldface, which the page marks as exact.')]],
  [
    'sq-feet-to-sq-yards',
    [
      b8(
        'The square foot is 9.290 304 E-02 m² (exact) and the square yard 8.361 274 E-01 m², nine times as large, so a square foot is one ninth of a square yard.',
      ),
    ],
  ],
  [
    'sq-km-to-sq-miles',
    [
      b8(
        'The square mile is 2.589 988 E+00 km² to the printed digits (a separate U.S. survey-foot variant is also listed; the calculator uses the international mile).',
      ),
    ],
  ],
  // --- Speed --------------------------------------------------------------------------------------------------
  [
    'mps-to-kph',
    [b8('The kilometre per hour is 2.777 778 E-01 m/s to the printed digits, which is 1 ÷ 3.6 (the calculator multiplies metres per second by 3.6).')],
  ],
  ['kph-to-mps', [b8('The kilometre per hour is 2.777 778 E-01 m/s to the printed digits (the calculator uses 1 ÷ 3.6).')]],
  ['kph-to-mph', [b8('The mile per hour is 1.609 344 E+00 km/h, printed in boldface, which the page marks as exact.')]],
  ['mph-to-kph', [b8('The mile per hour is 1.609 344 E+00 km/h, printed in boldface, which the page marks as exact.')]],
  [
    'mph-to-knots',
    [
      b8('The mile per hour is 4.4704 E-01 m/s (exact) and the knot (nautical mile per hour) is 5.144 444 E-01 m/s to the printed digits.'),
      nistFootnotes('Footnote 20: 1 nautical mile = 1852 m, the "International nautical mile" adopted in 1929.'),
    ],
  ],
  [
    'knots-to-mph',
    [
      b8('The mile per hour is 4.4704 E-01 m/s (exact) and the knot (nautical mile per hour) is 5.144 444 E-01 m/s to the printed digits.'),
      nistFootnotes('Footnote 20: 1 nautical mile = 1852 m, the "International nautical mile" adopted in 1929.'),
    ],
  ],
  [
    'speed-converter',
    [
      b8(
        'Metres per second: kilometre per hour 2.777 778 E-01, mile per hour 4.4704 E-01 (exact), knot (nautical mile per hour) 5.144 444 E-01; foot 3.048 E-01 m (exact).',
      ),
    ],
  ],
  // --- Time ---------------------------------------------------------------------------------------------------
  ['seconds-to-minutes', [DAY]],
  ['minutes-to-seconds', [DAY]],
  ['minutes-to-hours', [DAY]],
  ['hours-to-minutes', [DAY]],
  ['hours-to-days', [DAY]],
  ['days-to-hours', [DAY]],
  // --- Data ---------------------------------------------------------------------------------------------------
  ['bytes-to-kilobytes', [nistPrefixes('The prefix kilo means 10³ (thousand), so a kilobyte in the SI sense is 1,000 bytes.')]],
  ['kilobytes-to-megabytes', [nistPrefixes('The prefixes kilo and mega mean 10³ and 10⁶, so a megabyte is 1,000 kilobytes.')]],
  ['megabytes-to-kilobytes', [nistPrefixes('The prefixes kilo and mega mean 10³ and 10⁶, so a megabyte is 1,000 kilobytes.')]],
  ['megabytes-to-gigabytes', [nistPrefixes('The prefixes mega and giga mean 10⁶ and 10⁹, so a gigabyte is 1,000 megabytes.')]],
  ['gigabytes-to-megabytes', [nistPrefixes('The prefixes mega and giga mean 10⁶ and 10⁹, so a gigabyte is 1,000 megabytes.')]],
  ['gigabytes-to-terabytes', [nistPrefixes('The prefixes giga and tera mean 10⁹ and 10¹², so a terabyte is 1,000 gigabytes.')]],
  ['terabytes-to-gigabytes', [nistPrefixes('The prefixes giga and tera mean 10⁹ and 10¹², so a terabyte is 1,000 gigabytes.')]],
  [
    'gibibytes-to-gigabytes',
    [nistBinary('The page’s examples give 1 GB = 10⁹ B = 1 000 000 000 B and 1 GiB = 2³⁰ B = 1 073 741 824 B, so a gibibyte is 1.073741824 gigabytes.')],
  ],
  // --- Pressure -----------------------------------------------------------------------------------------------
  ['kilopascals-to-psi', [b8('The pound-force per square inch (psi) is 6.894 757 E+00 kPa to the printed digits.')]],
  ['psi-to-kilopascals', [b8('The pound-force per square inch (psi) is 6.894 757 E+00 kPa to the printed digits.')]],
  ['bar-to-psi', [b8('The bar is 1.0 E+02 kPa, printed in boldface (exact), and the psi is 6.894 757 E+00 kPa to the printed digits.')]],
  ['psi-to-bar', [b8('The bar is 1.0 E+02 kPa, printed in boldface (exact), and the psi is 6.894 757 E+00 kPa to the printed digits.')]],
  ['atmospheres-to-pascals', [b8('The standard atmosphere is 1.013 25 E+05 Pa, printed in boldface, which the page marks as exact.')]],
  ['atmospheres-to-psi', [b8('The standard atmosphere is 1.013 25 E+02 kPa (exact) and the psi 6.894 757 E+00 kPa to the printed digits.')]],
  [
    'mmhg-to-kilopascals',
    [
      b8('The conventional millimetre of mercury is 1.333 224 E+02 Pa to the printed digits (the calculator uses 133.322387415 Pa).'),
      nistFootnotes('Footnote 12: the factors for conventional mercury and water manometer pressure units are based on an ISO 80000-3 reference.'),
    ],
  ],
  // --- Energy -------------------------------------------------------------------------------------------------
  ['joules-to-calories', [CAL_TH, CAL_NOTE]],
  ['calories-to-joules', [CAL_TH, CAL_NOTE]],
  ['kilojoules-to-kcal', [CAL_TH, CAL_NOTE]],
  ['kcal-to-kilojoules', [CAL_TH, CAL_NOTE]],
  ['kcal-to-calories', [nistPrefixes('The prefix kilo means 10³ (thousand), so a kilocalorie is 1,000 calories.')]],
  ['kwh-to-joules', [b8('The kilowatt hour is 3.6 E+06 J (3.6 MJ), printed in boldface, which the page marks as exact.')]],
  [
    'kwh-to-btu',
    [
      b8('The kilowatt hour is 3.6 E+06 J (exact) and the International Table Btu is 1.055 056 E+03 J to the printed digits.'),
      nistFootnotes('Footnote 9: the exact conversion factor for the International Table Btu is 1.055 055 852 62 kJ.'),
    ],
  ],
  [
    'btu-to-kwh',
    [
      b8('The kilowatt hour is 3.6 E+06 J (exact) and the International Table Btu is 1.055 056 E+03 J to the printed digits.'),
      nistFootnotes('Footnote 9: the exact conversion factor for the International Table Btu is 1.055 055 852 62 kJ.'),
    ],
  ],
  // --- Temperature --------------------------------------------------------------------------------------------
  ['celsius-to-kelvin', CELSIUS],
  ['kelvin-to-celsius', CELSIUS],

  // --- Physics ------------------------------------------------------------------------------------------------
  ['ohms-law-calculator', [OHMS_LAW, ELECTRIC_POWER]],
  ['electrical-power-calculator', [ELECTRIC_POWER, OHMS_LAW]],
  ['kinetic-energy-calculator', [KINETIC_ENERGY, CAL_TH]],
  ['force-calculator', [NEWTON_SECOND]],
  ['final-velocity-calculator', [CONSTANT_ACCELERATION]],
  ['acceleration-calculator', [CONSTANT_ACCELERATION, GRAVITY]],
  ['power-calculator', [POWER_AS_RATE]],
  ['capacitor-energy-calculator', [CAPACITOR_ENERGY]],
  ['decibel-calculator', [SOUND_LEVEL]],
  ...MATH_AND_STATISTICS,
  ...FINANCE,
  ...HEALTH,
  ...FOOD_AND_GARDEN,
  ...ENERGY_AND_FOOTPRINT,
  ...CHEMISTRY_AND_BIOLOGY,
  ...EVERYDAY,
  ...BUSINESS_AND_MOTION,
  ...LAND_AND_PETS,
  ...GARDEN_LAB_KITCHEN,
  ...HEAT_BASES_AND_SPACING,
  ...BAKING_AND_ENGINES,
  ...BATCH_6,
  ...BATCH_7,
]);

// Referenced by later entries in this file; kept together so each source is declared once.
export const SHARED = { GRAVITY, GAS_CONSTANT, NEWTON_G, LIGHT_SPEED };
