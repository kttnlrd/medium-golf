// The run bot (tests/sim/rogueBot.ts) through whole holes of the roguelike: it never gets stuck,
// every hole ends with a sane score, targets only ever take strokes off, the wedge only wears
// (or comes back new), and a competent player pars most holes. The balance numbers themselves
// are npm run rogue:report's (tests/sim/rogue.report.ts).
import { describe, expect, it } from 'vitest';
import { playRogueRun } from '../sim/rogueBot';

describe('the run bot', () => {
  it('plays four seeded runs of three holes: no hang, sane scores, wear only down, mostly par or better', () => {
    const runs = [1, 2, 3, 4].map(seed => playRogueRun(seed, 3)),
      holes = runs.flatMap(r => r.holes);
    for (const r of runs) {
      expect(r.stuck, `seed ${r.seed}`).toBe(false);
      expect(r.holes.length, `seed ${r.seed}`).toBeGreaterThan(0);
      expect(r.lost || r.holes.length === 3, `seed ${r.seed}`).toBe(true);
      let wedge = 100;
      for (const h of r.holes) {
        expect(h.strokes).toBeGreaterThanOrEqual(1);
        expect(h.strokes).toBeLessThanOrEqual(h.par + 5);
        expect(h.net).toBeLessThanOrEqual(h.strokes);
        expect(h.net).toBeGreaterThanOrEqual(1);
        // the wedge wears, unless New Club was picked after the hole before
        const before = r.holes[r.holes.indexOf(h) - 1];
        if (!before?.picked.includes('new-club')) expect(h.wedge).toBeLessThanOrEqual(wedge);
        expect(h.wedge).toBeLessThan(100);
        wedge = h.wedge;
      }
    }
    expect(holes.filter(h => h.net <= h.par).length / holes.length).toBeGreaterThanOrEqual(0.5);
  }, 300_000);
});
