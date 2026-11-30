/**
 * Search-result wording for live pages whose own title or meta description is cut off in results (title over
 * about 60 characters, description over about 155) or leaves room unused (description under about 120).
 * Applied by the registry to the matching slug; the calculators' files and generators are not edited. Wording only:
 * every claim here is something the page itself shows. Titles and descriptions stay unique (`assertUniqueMeta`).
 * Changes are made on the live set only, so a title is not rewritten again on a hunch: change one when Search Console
 * shows a query it should match, and record why.
 */
export const COHORT1_SEO: ReadonlyMap<string, { title?: string; metaDescription?: string }> = new Map([
  [
    'amortization-calculator',
    {
      title: 'Amortization Calculator With Extra Payments',
      metaDescription:
        'See how extra monthly payments shorten a loan: the new payoff time, the total interest and the interest saved compared with paying only the minimum.',
    },
  ],
  ['auto-loan-calculator', { title: 'Auto Loan Calculator: Car Payment With Tax and Trade-In' }],
  [
    'bmi-calculator',
    {
      metaDescription:
        'Calculate BMI from your weight and height in metric or imperial units, with your WHO weight category and the healthy weight range for your height.',
    },
  ],
  [
    'celsius-to-fahrenheit',
    {
      title: 'Celsius to Fahrenheit Converter (°C to °F)',
      metaDescription:
        'Convert degrees Celsius to degrees Fahrenheit with the exact formula °F = °C × 9/5 + 32, plus a quick-reference table and a worked example.',
    },
  ],
  [
    'fahrenheit-to-celsius',
    {
      title: 'Fahrenheit to Celsius Converter (°F to °C)',
      metaDescription:
        'Convert degrees Fahrenheit to degrees Celsius with the exact formula °C = (°F − 32) × 5/9, plus a quick-reference table and a worked example.',
    },
  ],
  [
    'compound-interest-calculator',
    {
      title: 'Compound Interest Calculator: Future Value and Interest',
      metaDescription:
        'See how savings or an investment grow with compound interest. Enter the starting amount, rate, years and compounding frequency to get the future value.',
    },
  ],
  [
    'fraction-calculator',
    {
      metaDescription:
        'Add, subtract, multiply or divide two fractions. Get the answer in lowest terms, as a mixed number and as a decimal. Free, instant and exact.',
    },
  ],
  ['gcd-lcm-calculator', { title: 'GCD and LCM Calculator: Greatest Common Divisor and LCM' }],
  [
    'loan-calculator',
    {
      title: 'Loan Calculator: Monthly Payment and Total Interest',
      metaDescription:
        'Calculate the monthly payment, total interest and total repayment on a fixed-rate personal, auto or student loan from the amount, rate and term.',
    },
  ],
  [
    'mean-median-mode-calculator',
    {
      metaDescription: 'Enter a list of numbers and get the mean, median, mode, range, count and sum, with the sorted list shown. Free, instant and exact.',
    },
  ],
  [
    'miles-to-feet',
    {
      metaDescription:
        'Convert miles to feet instantly: 1 mile = 5,280 feet. Free length converter with the exact formula and a reference table for common distances.',
    },
  ],
  [
    'mortgage-calculator',
    {
      title: 'Mortgage Calculator: Monthly Payment and Total Cost',
      metaDescription:
        'Work out your monthly mortgage payment, total interest and total cost from the home price, down payment, interest rate and loan term. Free and exact.',
    },
  ],
  [
    'percentage-calculator',
    {
      title: 'Percentage Calculator: Percent Of, Change, What Percent',
      metaDescription:
        'Solve the three common percentage problems: what is X% of Y, X is what percent of Y, and the percentage change between two numbers. Exact answers.',
    },
  ],
  [
    'percentage-increase-calculator',
    {
      metaDescription: 'Work out the percentage increase (or decrease) from an old value to a new one, plus the absolute change. Free, instant and exact.',
    },
  ],
  ['pythagorean-theorem-calculator', { title: 'Pythagorean Theorem Calculator: Find a Missing Side' }],
  ['quadratic-formula-calculator', { title: 'Quadratic Formula Calculator: Roots and Discriminant' }],
]);
