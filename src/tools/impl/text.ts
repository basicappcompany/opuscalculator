import type { ToolSpec } from '../types';
import { TEXT_A } from './text-a';
import { TEXT_B } from './text-b';

/** Every tool in the text group. The widget loads this file on demand, so only these tools reach a text page. */
const TOOLS: ToolSpec[] = [...TEXT_A, ...TEXT_B];
export default TOOLS;
