// Medium Golf's island holes: the sea all round, and less rough on a harder hole.
import { describe, expect, it } from 'vitest';
import { buildCourse } from '../../src/game/course';
import { MEDIUM_HOLES } from '../../src/game/holes/medium';
import type { Hole } from '../../src/game/types';

/** The land's area (m2) on a 2 m grid over the hole's bounds and 40 m beyond. */
function land(hole: Hole): number {
  const c = buildCourse(hole),
    b = hole.bounds;
  let n = 0;
  for (let x = b.minX - 40; x <= b.maxX + 40; x += 2) for (let z = b.minZ - 40; z <= b.maxZ + 40; z += 2) if (c.surfaceAt(x, z) !== 'water') n++;
  return n * 4;
}

describe('island holes', () => {
  it('every Medium Golf hole is an island: sea beyond the shore, no OB, the tee and every cup dry', () => {
    for (const hole of MEDIUM_HOLES) {
      expect(hole.island, `hole ${hole.number}`).toBeDefined();
      const c = buildCourse(hole),
        b = hole.bounds;
      for (const [x, z] of [[b.minX - 30, b.minZ - 30], [b.maxX + 30, b.maxZ + 30], [b.minX - 200, 0], [0, b.minZ - 200]]) expect(c.surfaceAt(x, z)).toBe('water');
      expect(c.surfaceAt(hole.tee.x, hole.tee.z)).toBe('tee');
      for (const f of hole.flags ?? []) expect(c.surfaceAt(f.pin.x, f.pin.z), `hole ${hole.number} ${f.id}`).toBe('green');
      expect(c.heightAt(hole.tee.x, hole.tee.z)).toBeGreaterThan(c.waterY);
      // no tree in the sea
      for (const t of c.trees) expect(c.surfaceAt(t.x, t.z)).not.toBe('water');
    }
  });

  it('less rough makes a smaller island', () => {
    const hole = MEDIUM_HOLES[0],
      wide = land({ ...hole, island: { rough: 16 } }),
      tight = land({ ...hole, island: { rough: 4 } });
    expect(tight).toBeLessThan(wide * 0.8);
  });
});
