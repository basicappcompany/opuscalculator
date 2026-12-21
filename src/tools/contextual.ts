// Which free tools suit a calculator page. Matching is on whole words of the calculator's slug ("percentage" does not
// match "age"), and a tool is returned only if it is live (rule 6), so with TOOLS_WAVE at 0 nothing is returned.
import { getLiveTools, toolsWave } from './registry';

interface Rule {
  words: readonly string[];
  tools: readonly string[];
}

const RULES: readonly Rule[] = [
  { words: ['business', 'working', 'workday', 'workdays', 'weekday', 'weekdays'], tools: ['working-days', 'date-difference'] },
  {
    words: ['date', 'dates', 'calendar', 'countdown', 'birthday', 'anniversary', 'due'],
    tools: ['date-difference', 'day-of-week', 'working-days'],
  },
  { words: ['timezone', 'utc', 'gmt'], tools: ['time-zone-converter'] },
  {
    words: [
      'byte',
      'bytes',
      'bit',
      'bits',
      'kilobytes',
      'megabytes',
      'gigabytes',
      'terabytes',
      'storage',
      'bandwidth',
      'download',
      'upload',
      'mbps',
      'kbps',
      'gbps',
    ],
    tools: ['file-size-converter', 'download-time-calculator'],
  },
  {
    words: ['dice', 'random', 'coin', 'lottery', 'raffle'],
    tools: ['dice-roller', 'random-number-generator', 'random-picker'],
  },
  { words: ['words', 'roman', 'numeral', 'cheque'], tools: ['number-to-words'] },
  { words: ['invoice', 'vat', 'gst', 'markup', 'margin', 'freelance', 'billing'], tools: ['invoice-generator'] },
];

/** Slugs of live tools that fit this calculator, best first, at most `max`. Empty when none fit or no tool is live. */
export function toolsForCalculator(calculatorSlug: string, max = 4, wave = toolsWave()): string[] {
  const words = new Set(calculatorSlug.split('-'));
  const live = new Set(getLiveTools(wave).map((t) => t.slug));
  const out: string[] = [];
  for (const rule of RULES) {
    if (!rule.words.some((w) => words.has(w))) continue;
    for (const slug of rule.tools) if (live.has(slug) && !out.includes(slug)) out.push(slug);
  }
  return out.slice(0, max);
}
