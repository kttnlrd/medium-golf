// Medium Golf's roguelike run (game/rogue.ts): par or better to go on, targets, wear and
// breaking, the power-ups, the laps' rough.
import { describe, expect, it } from 'vitest';
import { MEDIUM_CLUBS } from '../../src/game/clubs';
import { buildCourse } from '../../src/game/course';
import { MEDIUM_HOLES } from '../../src/game/holes/medium';
import { POWERS, advance, beginHole, clubsInBag, createRogue, finishHole, hitTarget, hitsTarget, holeForLap, netStrokes, pickPower, spray, targetsFor, toPar, wearClub, type RogueState } from '../../src/game/rogue';

const fresh = (): RogueState => createRogue(7, MEDIUM_CLUBS);

describe('the run', () => {
  it('starts with every club but the putter at 100', () => {
    const r = fresh();
    expect(r.bag.map(c => c.id)).toEqual(MEDIUM_CLUBS.filter(c => c.id !== 'putter').map(c => c.id));
    expect(r.bag.every(c => c.durability === 100)).toBe(true);
    expect(clubsInBag(r, MEDIUM_CLUBS).map(c => c.id)).toContain('putter');
  });

  it('at par or under it goes on with three different power-ups on offer; over par it is lost', () => {
    const level = finishHole(fresh(), 3, 3);
    expect(level.status).toBe('playing');
    expect(level.offers).toHaveLength(3);
    expect(new Set(level.offers).size).toBe(3);
    const over = finishHole(fresh(), 4, 3);
    expect(over.status).toBe('over');
    expect(over.offers).toBeNull();
    // strokes in hand carry: 1 under, then 1 over is level
    const two = finishHole(pickPower(finishHole(fresh(), 2, 3), -1, MEDIUM_CLUBS), 4, 3);
    expect(toPar(two)).toBe(0);
    expect(two.status).toBe('playing');
  });

  it('a target takes a stroke off, once; the score never goes under 1', () => {
    const a = hitTarget(fresh(), 0)!;
    expect(a.credit).toBe(1);
    expect(hitTarget(a, 0)).toBeNull();
    expect(netStrokes(a, 3)).toBe(2);
    expect(netStrokes(hitTarget(a, 1)!, 1)).toBe(1);
    expect(finishHole(a, 4, 3).status).toBe('playing');
  });

  it('the ball passing through a target hits it', () => {
    const t = { x: 0, y: 3, z: -20, r: 1.5 };
    expect(hitsTarget(t, { x: 0, y: 2, z: -10 }, { x: 0, y: 4, z: -30 })).toBe(true);
    expect(hitsTarget(t, { x: 5, y: 2, z: -10 }, { x: 5, y: 4, z: -30 })).toBe(false);
  });

  it('a swing wears the club, a mishit and sand more; a worn club sprays wider; at 0 it breaks for good', () => {
    let r = fresh();
    const clean = wearClub(r, 'pitch'),
      bad = wearClub(r, 'pitch', { mishit: true, bunker: true });
    expect(clean.lost).toBeGreaterThan(0);
    expect(bad.lost).toBeGreaterThan(clean.lost);
    expect(wearClub(r, 'putter').lost).toBe(0);
    expect(spray(100)).toBe(0);
    expect(spray(20)).toBeGreaterThan(spray(60));
    let broke = false;
    for (let i = 0; i < 40 && !broke; i++) {
      const w = wearClub(r, 'pitch');
      r = w.state;
      broke = w.broke;
    }
    expect(broke).toBe(true);
    expect(r.bag.some(c => c.id === 'pitch')).toBe(false);
    expect(clubsInBag(r, MEDIUM_CLUBS).some(c => c.id === 'pitch')).toBe(false);
    // New Club brings it back
    const back = pickPower({ ...r, offers: ['new-club', 'calm', 'magnet'] }, 0, MEDIUM_CLUBS);
    expect(back.bag.find(c => c.id === 'pitch')?.durability).toBe(100);
  });

  it('a power-up picked plays on the next hole only', () => {
    let r = pickPower({ ...finishHole(fresh(), 3, 3), offers: ['head-start', 'bullseye', 'fresh-grips'] }, 0, MEDIUM_CLUBS);
    expect(r.next).toEqual(['head-start']);
    r = beginHole(advance(r, 0, 3).state);
    expect(r.active).toEqual(['head-start']);
    expect(r.credit).toBe(1);
    r = beginHole(advance(pickPower(finishHole(r, 3, 3), -1, MEDIUM_CLUBS), 1, 3).state);
    expect(r.active).toEqual([]);
    expect(r.credit).toBe(0);
    // Bullseye: two off a target; Fresh Grips: no wear
    expect(hitTarget({ ...fresh(), active: ['bullseye'] }, 0)!.credit).toBe(2);
    expect(wearClub({ ...fresh(), active: ['fresh-grips'] }, 'pitch').lost).toBe(0);
    expect(POWERS.length).toBeGreaterThanOrEqual(8);
  });

  it('after the last hole it goes round again, a lap on, with less rough (never under the least)', () => {
    const adv = advance(fresh(), 2, 3);
    expect(adv).toMatchObject({ index: 0, lapped: true });
    expect(adv.state.lap).toBe(1);
    const h = MEDIUM_HOLES[0];
    expect(holeForLap(h, 1).island!.rough).toBeLessThan(h.island!.rough);
    expect(holeForLap(h, 50).island!.rough).toBe(4);
    expect(holeForLap(h, 0)).toBe(h);
  });

  it('every hole has three targets on dry land, clear of the tee and the cups, the same each time', () => {
    for (const hole of MEDIUM_HOLES) {
      const c = buildCourse(hole),
        t = targetsFor(c);
      expect(t, `hole ${hole.number}`).toHaveLength(3);
      expect(targetsFor(c)).toEqual(t);
      for (const p of t) {
        expect(['rough', 'fairway']).toContain(c.surfaceAt(p.x, p.z));
        expect(Math.hypot(p.x - hole.tee.x, p.z - hole.tee.z)).toBeGreaterThan(10);
      }
    }
  });
});
