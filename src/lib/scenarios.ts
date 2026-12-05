import { runWith } from './calc-utils';
import type { CalculatorConfig } from './types';

export interface ScenarioTable {
  columns: { name: string; label: string }[];
  /** `inputs` are the values the row was worked out from, as the strings the widget's fields hold: a click on the row loads them. */
  rows: { label: string; inputs: Record<string, string>; results: Record<string, string> }[];
}

/**
 * Run calculate() for every scenario in the config so the table is computed, never typed in.
 * Returns null when the config defines no scenarios, and the layout then leaves the section out.
 */
export interface CompareTable {
  head: string[];
  rows: { label: string; cells: string[] }[];
}

/**
 * The "what if" table: the given values first, then each change in config.compare applied on top of them, all through the same
 * calculate(). Built at build time from the defaults (so it is in the page HTML) and again in the browser from what was typed.
 */
export function compareTable(config: CalculatorConfig, values: Record<string, unknown>): CompareTable | null {
  if (!config.compare?.length) return null;
  const cols = (config.compareOutputs ?? config.outputs.slice(0, 3).map((o) => o.name))
    .map((n) => config.outputs.find((o) => o.name === n))
    .filter((o): o is NonNullable<typeof o> => !!o);
  const rows = [{ label: 'Your numbers', over: {} as Record<string, unknown> }, ...config.compare.map((c) => ({ label: c.label, over: c.change(values) }))];
  return {
    head: cols.map((c) => c.label.replace(/ *\(.*?\) *$/, '')),
    rows: rows.map((r) => {
      const out = config.calculate({ ...values, ...r.over });
      return { label: r.label, cells: cols.map((c) => out[c.name] ?? '') };
    }),
  };
}

export function scenarioTable(config: CalculatorConfig): ScenarioTable | null {
  if (!config.scenarios?.length) return null;
  return {
    columns: config.outputs.map((o) => ({ name: o.name, label: o.label })),
    rows: config.scenarios.map((s) => ({
      label: s.label,
      inputs: Object.fromEntries(Object.entries(s.inputs).map(([k, v]) => [k, String(v)])),
      results: runWith(config, s.inputs),
    })),
  };
}
