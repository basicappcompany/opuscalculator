// Which free tools suit a calculator page. Matching is on whole words of the calculator's slug ("percentage" does not
// match "age"), and a tool is returned only if it is live (rule 6), so with TOOLS_WAVE at 0 nothing is returned.
import { getLiveTools, toolsWave } from './registry';

interface Rule {
  /** Whole words of the slug; a calculator matches if it has any of them. */
  words?: readonly string[];
  /** Exact calculator slugs, for a clear fit that no safe word expresses (a "color" word also names a resistor code). */
  slugs?: readonly string[];
  tools: readonly string[];
}

export const CONTEXT_RULES: readonly Rule[] = [
  { words: ['business', 'working', 'workday', 'workdays', 'weekday', 'weekdays'], tools: ['working-days', 'date-difference'] },
  {
    words: ['date', 'dates', 'calendar', 'countdown', 'anniversary', 'due'],
    tools: ['date-difference', 'day-of-week', 'working-days'],
  },
  { words: ['timezone', 'utc', 'gmt'], tools: ['time-zone-converter'] },
  {
    words: ['byte', 'bytes', 'kilobytes', 'megabytes', 'gigabytes', 'terabytes', 'storage', 'bandwidth', 'download', 'upload', 'mbps', 'kbps', 'gbps'],
    tools: ['file-size-converter', 'download-time-calculator'],
  },
  {
    words: ['dice', 'random', 'coin', 'lottery', 'raffle'],
    tools: ['dice-roller', 'random-number-generator', 'random-picker'],
  },
  { words: ['words', 'roman', 'numeral', 'cheque'], tools: ['number-to-words'] },
  { words: ['invoice', 'vat', 'gst', 'markup', 'margin', 'freelance', 'billing'], tools: ['invoice-generator'] },
  {
    slugs: [
      'reading-time-calculator',
      'speaking-time-calculator',
      'typing-speed-calculator',
      'word-count-to-pages-calculator',
      'flesch-reading-ease-calculator',
    ],
    tools: ['word-counter', 'character-counter'],
  },
  { slugs: ['rgb-colour-converter-calculator'], tools: ['color-converter', 'contrast-checker'] },
  { slugs: ['contrast-ratio-calculator'], tools: ['contrast-checker', 'color-converter'] },
  { slugs: ['unix-timestamp-converter-calculator', 'utc-offset-time-converter-calculator'], tools: ['unix-timestamp', 'time-zone-converter'] },
  { slugs: ['password-entropy-calculator'], tools: ['password-strength-checker', 'password-generator'] },
  { slugs: ['text-to-binary-converter', 'binary-to-text-converter'], tools: ['base64'] },
  { slugs: ['age-calculator', 'baby-age-calculator', 'leap-year-calculator', 'week-number-calculator'], tools: ['date-difference', 'day-of-week'] },
  { slugs: ['raw-image-size-calculator'], tools: ['file-size-converter'] },
];

/** Slugs of live tools that fit this calculator, best first, at most `max`. Empty when none fit or no tool is live. */
export function toolsForCalculator(calculatorSlug: string, max = 4, wave = toolsWave()): string[] {
  const words = new Set(calculatorSlug.split('-'));
  const live = new Set(getLiveTools(wave).map((t) => t.slug));
  const out: string[] = [];
  for (const rule of CONTEXT_RULES) {
    if (!rule.slugs?.includes(calculatorSlug) && !rule.words?.some((w) => words.has(w))) continue;
    for (const slug of rule.tools) if (live.has(slug) && !out.includes(slug)) out.push(slug);
  }
  return out.slice(0, max);
}
