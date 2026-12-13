// Medium Golf's fun test course (design/medium-golf-design.md, M0): three hand-made compact,
// hilly holes (data/holes/medium/), each with a Home flag and two bonus flags. Checked against
// the schema on load; the course rules (validate.ts) run in the tests and the build.
import raw1 from '../../../data/holes/medium/hole1.json';
import raw2 from '../../../data/holes/medium/hole2.json';
import raw3 from '../../../data/holes/medium/hole3.json';
import type { Hole } from '../types';
import { parseHole } from './validate';

export const MEDIUM_HOLES: readonly Hole[] = [
  parseHole(raw1, 'data/holes/medium/hole1.json'),
  parseHole(raw2, 'data/holes/medium/hole2.json'),
  parseHole(raw3, 'data/holes/medium/hole3.json'),
];
