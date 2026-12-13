import type { FaqEntry } from '../lib/types';

/**
 * Extra questions and stated assumptions for live Cohort 1 pages (5 Dec 2026), applied by `withExtras` in the registry after the
 * promotion list. Like that list it leaves each calculator's own file and generator alone, and it never touches the intro (the
 * similarity gate compares intros). Every question is a real one a visitor asks of that tool, every number in an answer was run
 * through the calculator or worked by hand, and a test (tests/cohort1-extras.test.ts) re-runs them. Add to it through a pull
 * request; a question must be unique across the whole site (the quality gate rejects identical FAQ entries).
 */
export interface Extras {
  faq?: FaqEntry[];
  assumptions?: string[];
}

const q = (question: string, answer: string): FaqEntry => ({ question, answer });

export const COHORT1_EXTRAS: ReadonlyMap<string, Extras> = new Map<string, Extras>([
  [
    'mean-median-mode-calculator',
    {
      faq: [
        q(
          'How does one very large value change the mean and the median?',
          'The mean moves a lot and the median hardly at all. Adding 90 to the default list of nine numbers raises the mean from 6.2222 to 14.6, while the median only goes from 6 to 7. That is why the median is the safer summary when a few values sit far from the rest.',
        ),
        q(
          'Can I use negative numbers, decimals or a column from a spreadsheet?',
          'Yes. Separate the values with commas, spaces or new lines, so a pasted column works. The list -2.5, 4 and 10, for example, has a mean of 3.8333, a median of 4 and a range of 12.5.',
        ),
        q(
          'What does the range tell me?',
          'The range is the largest value minus the smallest, so it measures spread using only the two extremes. For the default list it is 9 − 3 = 6.',
        ),
      ],
      assumptions: [
        'Every number you enter counts once, so a value written twice is counted twice; that is how the mode finds the most frequent value.',
        'When every value appears only once, the mode is reported as "No value repeats" instead of naming a value.',
      ],
    },
  ],
  [
    'quadratic-formula-calculator',
    {
      faq: [
        q(
          'How do I write the quadratic in factored form from its roots?',
          'If the roots are x₁ and x₂, the quadratic is a(x − x₁)(x − x₂). For the default x² − 5x + 6 the roots are 3 and 2, so it factors as (x − 3)(x − 2).',
        ),
        q(
          'What does the vertex of a quadratic mean?',
          'The vertex is the turning point of the parabola, at x = −b ÷ 2a. It is the lowest point when a is positive and the highest when a is negative. For the default it is (2.5, −0.25).',
        ),
        q(
          'How does the discriminant decide which kind of roots I get?',
          'The discriminant is b² − 4ac. Above zero there are two real roots (2x² + 3x − 5 gives 49 and roots 1 and −2.5), at zero one repeated root (x² − 4x + 4 gives 0 and root 2), and below zero two complex roots (x² + 2x + 5 gives −16 and roots −1 ± 2i).',
        ),
      ],
      assumptions: ['When the discriminant is negative the roots are shown as complex numbers in the form p ± qi, with i the square root of −1.'],
    },
  ],
  [
    'fraction-calculator',
    {
      faq: [
        q(
          'How do I add fractions with different denominators?',
          'Rewrite both over a common denominator, add the numerators, then reduce. For 3/4 + 5/6 use 12: 9/12 + 10/12 = 19/12, which is 1 7/12 as a mixed number.',
        ),
        q('How do I divide one fraction by another?', 'Multiply by the reciprocal of the second fraction. 1/2 ÷ 1/3 becomes 1/2 × 3/1 = 3/2, which is 1 1/2.'),
        q('How do I multiply fractions?', 'Multiply the numerators together and the denominators together, then reduce. 2/3 × 3/8 = 6/24 = 1/4.'),
      ],
      assumptions: ['The answer is always shown in lowest terms, so 6/24 appears as 1/4; the mixed number and decimal are given beside it.'],
    },
  ],
  [
    'percentage-increase-calculator',
    {
      faq: [
        q(
          'What is the formula for percentage increase?',
          'Subtract the old value from the new one, divide by the old value and multiply by 100. From 80 to 100: (100 − 80) ÷ 80 × 100 = 25%.',
        ),
        q(
          'What does a negative percentage change mean?',
          'The new value is lower than the old one, so the change is really a decrease. Going from 100 to 80 shows −20%.',
        ),
        q(
          'Does it matter which value goes in as the old one?',
          'Yes. The old value is the base the change is measured against, so swapping the two gives a different percentage: 50 to 100 is a 100% rise, while 100 to 50 is a 50% fall.',
        ),
        q(
          'How do I increase a number by a percentage?',
          'Multiply it by 1 plus the percentage written as a decimal. A 15% increase on 20 is 20 × 1.15 = 23, and a 25% increase on 11 is 11 × 1.25 = 13.75. Entering 20 as the old value and 23 as the new one confirms a 15% change.',
        ),
        q(
          'Can I enter figures in millions or thousands?',
          'Yes, as long as both values use the same unit. A rise from 5.3 million to 16.5 million is a 211.3208% increase whether you type 5.3 and 16.5 or 5,300,000 and 16,500,000. Only the absolute change comes out in the unit you typed: 11.2, meaning 11.2 million.',
        ),
        q(
          'Is a percentage gain the same as a percentage increase?',
          'Yes. A gain on a price or an investment is a percentage increase measured from what you started with. A share bought at 40 and sold at 52 has gained 12, which is 30%.',
        ),
      ],
    },
  ],
  [
    'percentage-decrease-calculator',
    {
      faq: [
        q(
          'What is the formula for percentage decrease?',
          'Subtract the new value from the original, divide by the original and multiply by 100. From 50 to 40: (50 − 40) ÷ 50 × 100 = 20%.',
        ),
        q(
          'How do I find the original value before a percentage decrease?',
          'Divide the new value by one minus the decrease written as a decimal. If a price is now 60 after a 25% decrease, the original was 60 ÷ 0.75 = 80.',
        ),
        q(
          'Is a decrease always measured against the original value?',
          'Yes. A fall from 80 to 60 is 25% of 80. Getting back from 60 to 80 is a rise of 20 on a base of 60, which is 33.33%, so the two percentages differ.',
        ),
        q(
          'What is the percent of decrease from 10 to 4?',
          'It is 60%: the drop is 6, and 6 ÷ 10 = 0.6. In the same way, 8 to 2 is a 75% decrease and 6 to 3 is a 50% decrease.',
        ),
        q(
          'How do I write a percentage decrease as an expression?',
          'Decreasing x by a percentage leaves x × (1 − the rate as a decimal). A 67% decrease is x − 0.67x = 0.33x. That is why going from 100 to 33 shows a 67% decrease and a new value of 0.33 times the old.',
        ),
        q(
          'Is a percentage reduction the same as a percentage decrease?',
          'Yes, the two names describe the same calculation. A price cut from 250 to 200 falls by 50, which is a 20% reduction, and the new price is 0.8 times the old one.',
        ),
      ],
    },
  ],
  [
    'kg-to-pounds',
    {
      faq: [
        q('How many pounds is 1,000 kilograms?', '1,000 kilograms is 2,204.6226 pounds. That is one metric tonne, so a tonne is a little over 2,200 pounds.'),
        q(
          'How do I turn kilograms into pounds and ounces?',
          'Convert to pounds, keep the whole pounds and multiply the decimal part by 16, because a pound has 16 ounces. 76.2 kg is 167.99224 lb, which is 167 lb and 0.99224 × 16 ≈ 15.9 oz.',
        ),
        q('Are kilos the same as kilograms?', 'Yes. "Kilo" is everyday shorthand for kilogram, so 1.5 kilos is 1.5 kg, which is 3.3069339 pounds.'),
      ],
    },
  ],
  [
    'age-calculator',
    {
      faq: [
        q(
          'How old am I if I was born in 1980?',
          'It depends on whether your birthday has come yet this year. On 13 December 2026, someone born on 15 March 1980 is 46 years, 8 months and 28 days old, while someone born on 20 December 1980 is still 45 (45 years, 11 months and 23 days) and turns 46 a week later. Enter your full date of birth for your exact age.',
        ),
        q(
          'How old will someone be in a future year?',
          'Put the future date in the "Age at date" field. Someone born on 1 July 2010 will be 17 years, 5 months and 30 days old on 31 December 2027, and their next birthday after that is on 1 July 2028.',
        ),
        q(
          'How do I work out the age between two years, such as 1968 and 2026?',
          'Subtract the years, then take one away if the birthday has not yet come in the later year. For a birth on 10 August 1968, 2026 − 1968 = 58, and because 10 August has passed by 13 December 2026 the age is 58 years, 4 months and 3 days.',
        ),
      ],
    },
  ],
  [
    'cm-to-inches',
    {
      faq: [
        q(
          'How do I convert centimeters to feet and inches?',
          'Convert to inches, then take out whole feet of 12 inches each. 184.5 cm is 72.64 inches, which is 6 ft 0.64 in; the calculator shows the feet-and-inches form beside the decimal.',
        ),
        q(
          'How many inches is 605 centimeters?',
          '605 cm is 238.19 inches, or 19 ft 10.19 in. To the nearest sixteenth of an inch, as on a tape measure, it is 238 3/16 in.',
        ),
        q(
          'How do I convert a size such as 20 cm by 5 cm to inches?',
          'Convert each side on its own. 20 cm is 7.87 inches (7 7/8 in to the nearest sixteenth) and 5 cm is 1.97 inches (1 15/16 in), so 20 cm × 5 cm is about 7.87 in × 1.97 in.',
        ),
      ],
    },
  ],
  [
    'pythagorean-theorem-calculator',
    {
      faq: [
        q(
          'How do I find a leg when I know the hypotenuse and the other leg?',
          'Subtract the square of the known leg from the square of the hypotenuse and take the square root: a = √(c² − b²). With c = 10 and b = 8 that is √(100 − 64) = 6.',
        ),
        q(
          'What if the answer is not a whole number?',
          'Most pairs of legs do not give a whole hypotenuse. Legs of 5 and 7 give √74 ≈ 8.6023, shown to four decimal places.',
        ),
        q('Do all the sides need the same unit?', 'Yes. Use one unit for every side. The missing side comes out in that unit, and the area in its square.'),
      ],
      assumptions: ['The triangle must have a right angle, and c is the side opposite it, which is the longest side.'],
    },
  ],
  [
    'gcd-lcm-calculator',
    {
      faq: [
        q('How do I get the LCM from the GCD?', 'For two numbers, LCM = (a × b) ÷ GCD. For 48 and 18 the GCD is 6, so the LCM is 48 × 18 ÷ 6 = 144.'),
        q(
          'What do the Euclidean steps show?',
          'Each step divides the larger number by the smaller and keeps the remainder, until the remainder is zero. For 48 and 18: 48 = 2 × 18 + 12, 18 = 1 × 12 + 6, 12 = 2 × 6 + 0. That is 3 steps, and the GCD is the last divisor, 6.',
        ),
        q(
          'Which is bigger, the GCD or the LCM?',
          'The GCD is never larger than either number and the LCM is never smaller. 84 and 36 give a GCD of 12 and an LCM of 252.',
        ),
      ],
    },
  ],
]);
