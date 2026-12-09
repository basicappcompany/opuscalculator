import { TEXT_AD } from './batch-twentynine';
import { TEXT_AC } from './batch-twentyeight';
import { TEXT_AB } from './batch-twentysix';
import { TEXT_AA } from './batch-twentyfive';
import { TEXT_Z } from './batch-twentyfour';
import { TEXT_Y } from './batch-twentythree';
import { TEXT_X } from './batch-twentytwo';
import { TEXT_W } from './batch-twentyone';
import { TEXT_V } from './batch-twenty';
import { TEXT_U } from './batch-nineteen';
import { TEXT_T } from './batch-eighteen';
import { TEXT_S } from './batch-seventeen';
import { TEXT_R } from './batch-sixteen';
import { TEXT_Q } from './batch-fifteen';
import { TEXT_P } from './batch-fourteen';
import { TEXT_O } from './batch-thirteen';
import { TEXT_N } from './batch-twelve';
import { TEXT_M } from './batch-eleven';
import { TEXT_L } from './batch-ten';
import { TEXT_K } from './batch-nine';
import { TEXT_J } from './batch-eight';
import { TEXT_I } from './batch-seven';
import { TEXT_H } from './batch-six';
import { TEXT_G } from './batch-five';
import { TEXT_F } from './batch-four';
import { TEXT_E } from './batch-three';
import { TEXT_D } from './batch-two';
import type { ToolSpec } from '../types';
import { TEXT_A } from './text-a';
import { TEXT_B } from './text-b';
import { TEXT_C } from './text-c';

/** Every tool in the text group. The widget loads this file on demand, so only these tools reach a text page. */
const TOOLS: ToolSpec[] = [
  ...TEXT_A,
  ...TEXT_B,
  ...TEXT_C,
  ...TEXT_D,
  ...TEXT_E,
  ...TEXT_F,
  ...TEXT_G,
  ...TEXT_H,
  ...TEXT_I,
  ...TEXT_J,
  ...TEXT_K,
  ...TEXT_L,
  ...TEXT_M,
  ...TEXT_N,
  ...TEXT_O,
  ...TEXT_P,
  ...TEXT_Q,
  ...TEXT_R,
  ...TEXT_S,
  ...TEXT_T,
  ...TEXT_U,
  ...TEXT_V,
  ...TEXT_W,
  ...TEXT_X,
  ...TEXT_Y,
  ...TEXT_Z,
  ...TEXT_AA,
  ...TEXT_AB,
  ...TEXT_AC,
  ...TEXT_AD,
];
export default TOOLS;
