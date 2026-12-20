// elevation.ridges: a ridge or trough that follows a curved line (docs/course-format.md).
import { describe, expect, it } from 'vitest';
import { elevationFn } from '../../src/game/course';
import { MEDIUM_HOLES } from '../../src/game/holes/medium';
import { parseHole } from '../../src/game/holes/validate';
import type { Hole } from '../../src/game/types';

const base: Hole = { ...MEDIUM_HOLES[0], elevation: undefined };
const bent = [{ x: 0, z: 0 }, { x: 0, z: -40 }, { x: 30, z: -70 }];

describe('ridges', () => {
  it('raise the ground along a bent line, level over the flat share, nothing past the width', () => {
    const f = elevationFn({ ...base, elevation: { ridges: [{ points: bent, halfWidth: 10, h: 6, flat: 0.5 }] } })!;
    expect(f(0, -20)).toBeCloseTo(6, 6); // on the line
    expect(f(15, -55)).toBeCloseTo(6, 6); // on the bend's diagonal
    expect(f(4, -20)).toBeCloseTo(6, 6); // inside the flat share
    expect(f(7.5, -20)).toBeGreaterThan(0);
    expect(f(7.5, -20)).toBeLessThan(6);
    expect(f(12, -20)).toBe(0); // past the half width
    expect(f(0, -70)).toBe(0); // off the bend's inside corner
  });
  it('a negative one is a trough, and they add to mounds', () => {
    const f = elevationFn({ ...base, elevation: { mounds: [{ x: 0, z: -20, rx: 30, rz: 30, h: 2, flat: 0.9 }], ridges: [{ points: bent, halfWidth: 8, h: -5 }] } })!;
    expect(f(0, -20)).toBeCloseTo(-3, 6);
  });
  it('the validator wants points, a half width and a height', () => {
    const parse = (r: unknown) => () => parseHole(JSON.parse(JSON.stringify({ ...MEDIUM_HOLES[0], elevation: { ridges: [r] } })), 'ridge');
    expect(parse({ points: bent, halfWidth: 10, h: 3 })).not.toThrow();
    expect(parse({ points: [bent[0]], halfWidth: 10, h: 3 })).toThrow(/ridges\[0\]\.points/);
    expect(parse({ points: bent, halfWidth: 0.5, h: 3 })).toThrow(/halfWidth/);
    expect(parse({ points: bent, halfWidth: 10, h: 3, flat: 1 })).toThrow(/flat/);
    expect(parse({ points: bent, halfWidth: 10, h: 3, wobble: 1 })).toThrow(/wobble/);
  });
});
