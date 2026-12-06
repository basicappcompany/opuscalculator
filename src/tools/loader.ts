import type { ToolGroup, ToolSpec } from './types';

type Loader = () => Promise<{ default: ToolSpec[] }>;

/** One dynamic import per group, so a visitor downloads the code of the tools in that group only. */
const LOADERS: Partial<Record<ToolGroup, Loader>> = {
  text: () => import('./impl/text'),
  generators: () => import('./impl/generators'),
  developer: () => import('./impl/developer'),
  data: () => import('./impl/data'),
  security: () => import('./impl/security'),
  design: () => import('./impl/design'),
  time: () => import('./impl/time'),
  business: () => import('./impl/business'),
  social: () => import('./impl/social'),
  files: () => import('./impl/files'),
};

export async function loadTool(slug: string, group: ToolGroup): Promise<ToolSpec> {
  const load = LOADERS[group];
  if (!load) throw new Error(`No tool file for group "${group}"`);
  const tool = (await load()).default.find((t) => t.slug === slug);
  if (!tool) throw new Error(`Group "${group}" has no tool "${slug}"`);
  return tool;
}

/** Groups that have a loader. A test checks every registry group is listed here. */
export const LOADED_GROUPS = Object.keys(LOADERS) as ToolGroup[];
