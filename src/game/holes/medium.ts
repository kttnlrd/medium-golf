// Medium Golf's course: nine hand-made island holes (data/holes/medium/), each built round one
// gimmick (docs/hole-gimmicks.md) and each with a Home flag and two bonus flags, in order of
// difficulty (less rough as the run goes on). Checked against the schema on load; the course
// rules (validate.ts) run in the tests and the build.
import raw1 from '../../../data/holes/medium/hole1.json';
import raw2 from '../../../data/holes/medium/hole2.json';
import raw3 from '../../../data/holes/medium/hole3.json';
import raw4 from '../../../data/holes/medium/hole4.json';
import raw5 from '../../../data/holes/medium/hole5.json';
import raw6 from '../../../data/holes/medium/hole6.json';
import raw7 from '../../../data/holes/medium/hole7.json';
import raw8 from '../../../data/holes/medium/hole8.json';
import raw9 from '../../../data/holes/medium/hole9.json';
import type { Hole } from '../types';
import { parseHole } from './validate';

export const MEDIUM_HOLES: readonly Hole[] = [raw1, raw2, raw3, raw4, raw5, raw6, raw7, raw8, raw9].map((raw, i) => parseHole(raw, `data/holes/medium/hole${i + 1}.json`));
