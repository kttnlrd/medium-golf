// Medium Golf's holes: the wedge's carries (full, punch, flop), the flag rules (target, the
// extra pick, the hole-in-one, the pick-up), every cup taking the ball, the first flag sunk
// ending the hole, the target and shape controls, the hole files' flag rules, and the bot:
// Home parred at least half the time, the same seed giving the same round.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { BallSim } from '../../src/game/ball';
import { MEDIUM_CLUBS, shotParams, type ShotShape } from '../../src/game/clubs';
import { buildCourse } from '../../src/game/course';
import { MEDIUM_HOLES } from '../../src/game/holes/medium';
import { flagIssues, parseHole, validateHole } from '../../src/game/holes/validate';
import { applyResult, createMedium, flagResult, flagsOf, pickUpAt } from '../../src/game/medium';
import { seededStreams } from '../../src/game/rng';
import { Session } from '../../src/game/session';
import type { Hole, HoleFlag } from '../../src/game/types';
import { playMediumHole } from '../sim/mediumBot';

const STEP = 1 / 60;

/** A full-power shot on flat fairway, no wind: the carry (first landing) and the rest. */
function fly(club: string, shape: ShotShape): { carry: number; rest: number; apex: number } {
  const sim = new BallSim({ heightAt: () => 0, surfaceAt: () => 'fairway' });
  sim.place(0, 0);
  sim.launch(shotParams({ clubId: club, shape, power: 1, accuracy: 0, lie: 'fairway', aimYaw: 0 }));
  let carry = 0,
    apex = 0;
  sim.onEvent = t => {
    if (t === 'land' && !carry) carry = -sim.position.z;
  };
  for (let i = 0; i < 240 * 30 && sim.phase !== 'rest'; i++) {
    sim.step(1 / 240);
    apex = Math.max(apex, sim.position.y);
  }
  return { carry, rest: -sim.position.z, apex };
}

describe('the Medium Golf bag: one wedge and the putter', () => {
  it('the wedge carries 65 m full, each shape within 2 m of its table', () => {
    expect(MEDIUM_CLUBS.map(c => c.id)).toEqual(['wedge', 'putter']);
    for (const c of MEDIUM_CLUBS) {
      if (!c.shapes) continue;
      expect(Math.abs(fly(c.id, 'full').carry - c.carry), `${c.id} full`).toBeLessThan(2);
      for (const sh of ['punch', 'flop'] as const) expect(Math.abs(fly(c.id, sh).carry - c.shapes[sh]!.carry), `${c.id} ${sh}`).toBeLessThan(2);
    }
  });
  it('a punch flies low, a flop high', () => {
    const p = fly('wedge', 'punch'),
      f = fly('wedge', 'full'),
      h = fly('wedge', 'flop');
    expect(p.apex).toBeLessThan(f.apex * 0.6);
    expect(h.apex).toBeGreaterThan(f.apex);
    // the flop stops close to where it lands, the punch runs
    expect(h.rest - h.carry).toBeLessThan(p.rest - p.carry);
  });
});

describe('the flag rules', () => {
  const hole = MEDIUM_HOLES[0],
    [home, blue] = flagsOf(hole);
  it('a bonus flag at or under its target pays an extra pick; over pays nothing', () => {
    const at = flagResult(hole, blue, blue.target);
    expect(at.won).toBe(true);
    expect(at.prize?.kind).toBe('pick');
    expect(at.picks).toBe(1);
    const over = flagResult(hole, blue, blue.target + 2);
    expect(over.won).toBe(false);
    expect(over.prize).toBeNull();
    expect(over.picks).toBe(0);
  });
  it('Home plays for par: no prize, unless it is a hole-in-one', () => {
    expect(flagResult(hole, home, home.target - 1).picks).toBe(0);
    expect(flagResult(hole, home, 1).picks).toBe(1);
  });
  it('a hole-in-one on a bonus flag pays two picks', () => {
    const ace = flagResult(hole, blue, 1);
    expect(ace.ace).toBe(true);
    expect(ace.picks).toBe(2);
  });
  it('the prizes are recorded; picking up is Home target + 4 for nothing', () => {
    let st = createMedium(3);
    st = applyResult(st, flagResult(hole, blue, 2), 0);
    expect(st.prizes.map(p => p.flagId)).toEqual(['blue']);
    expect(pickUpAt(hole)).toBe(home.target + 4);
    expect(flagResult(hole, home, pickUpAt(hole), true).prize).toBeNull();
  });
});

describe('every cup takes the ball', () => {
  it('a slow roll over a bonus cup drops there (its index)', () => {
    const sim = new BallSim({ heightAt: () => 0, surfaceAt: () => 'green', cup: { x: 0, z: -40, radius: 0.16, captureSpeed: 2.4 }, moreCups: [{ x: 0, z: -5 }] });
    sim.place(0, 0);
    sim.launch(shotParams({ clubId: 'putter', power: 0.56, accuracy: 0, lie: 'green', aimYaw: 0, putterRange: 10 }));
    for (let i = 0; i < 240 * 10 && sim.phase !== 'rest' && sim.phase !== 'holed'; i++) sim.step(1 / 240);
    expect(sim.phase).toBe('holed');
    expect(sim.cupIndex).toBe(1);
  });
});

/** A Medium Golf session on hole `index`, aimed at `flag`, the ball `putt` m from its pin. */
function session(index: number, flag: string, putt: number, seed = 1): Session {
  const streams = seededStreams(seed),
    wind = streams('wind');
  const s = new Session({ difficulty: 'medium', holes: MEDIUM_HOLES, firstHole: index, testFlag: flag, testPutt: putt, random: { wind: () => wind, ball: streams('ball') } });
  s.worldReady();
  s.start();
  for (let i = 0; i < 2000 && s.state !== 'address'; i++) {
    if (s.flow.is('flyover', 'walk')) s.pressSwing();
    s.update(STEP);
  }
  return s;
}

/** Putts at `power` (of the meter) and steps on until the ball stops or drops. */
function putt(s: Session, power: number): void {
  s.pressSwing();
  for (let n = 0; s.meter.state === 'power' && s.meter.power < power && n < 600; n++) s.update(STEP);
  s.releaseSwing();
  for (let n = 0; n < 60 * 60 && !s.flow.is('address', 'holed', 'card'); n++) {
    if (s.flow.is('walk')) s.pressSwing();
    s.update(STEP);
  }
}

describe('a Medium Golf hole', () => {
  it('the first flag sunk ends the hole: a bonus flag within its target wins its prize', () => {
    const s = session(0, 'blue', 0.6);
    expect(s.targetFlag.id).toBe('blue');
    putt(s, s.putt!.pin);
    expect(s.state).toBe('holed');
    expect(s.lastFlag?.flagId).toBe('blue');
    expect(s.lastFlag?.won).toBe(true);
    expect(s.medium!.prizes.map(p => p.flagId)).toEqual(['blue']);
    expect(s.scores[0]).toBe(s.lastFlag!.strokes);
  });
  it('over the target: the flag ends the hole for no prize', () => {
    const s = session(0, 'blue', 3);
    // two feeble putts, then in
    putt(s, 0.04);
    putt(s, 0.04);
    for (let i = 0; i < 6 && s.state === 'address'; i++) putt(s, s.putt!.pin);
    expect(s.state).toBe('holed');
    expect(s.lastFlag?.flagId).toBe('blue');
    expect(s.lastFlag!.strokes).toBeGreaterThan(2);
    expect(s.lastFlag?.won).toBe(false);
    expect(s.medium!.prizes).toEqual([]);
  });
  it('G cycles the flag aimed at (the pin, distances follow); F the shot shape', () => {
    const s = session(0, 'home', 0);
    expect(s.targetFlag.id).toBe('home');
    const d0 = s.distToPin();
    s.cycleTarget();
    expect(s.targetFlag.id).toBe('blue');
    expect(s.distToPin()).not.toBeCloseTo(d0, 0);
    s.cycleTarget();
    s.cycleTarget();
    expect(s.targetFlag.id).toBe('home');
    expect(s.shape).toBe('full');
    const full = s.club.carry;
    s.cycleShape();
    expect(s.shape).toBe('punch');
    expect(s.clubKey).toMatch(/:punch$/);
    expect(s.club.carry).toBeLessThan(full);
    s.cycleShape();
    expect(s.shape).toBe('flop');
    s.cycleShape();
    expect(s.shape).toBe('full');
  });
});

describe('the fun test holes', () => {
  const dir = resolve(__dirname, '../../data/holes/medium');
  it('nine holes, 40 to 180 m, par 2 to 4, three distinct flags each, valid', () => {
    expect(MEDIUM_HOLES).toHaveLength(9);
    expect(MEDIUM_HOLES.map(h => h.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const f of readdirSync(dir).filter(f => f.endsWith('.json'))) {
      const hole = parseHole(JSON.parse(readFileSync(resolve(dir, f), 'utf8')), f);
      expect(validateHole(hole), f).toEqual([]);
      expect(hole.flags).toHaveLength(3);
      expect(new Set(hole.flags!.map(x => x.tier)).size).toBe(3);
      expect(hole.par).toBeGreaterThanOrEqual(2);
      expect(hole.par).toBeLessThanOrEqual(4);
      // within the hazard budget (design 3.3): 1 per 15 m of the Home flag's length + 1 a bonus
      // flag; a dangerous one (the car road) counts 2. A cap, not a quota: on the gimmick holes
      // (docs/hole-gimmicks.md) the ground is the hazard
      const len = Math.hypot(hole.pin.x - hole.tee.x, hole.pin.z - hole.tee.z),
        budget = Math.floor(len / 15) + hole.flags!.length - 1,
        hazards = (hole.entities ?? []).reduce((n, e) => n + (e.type === 'car_road' ? 2 : 1), 0);
      expect(hazards, f).toBeLessThanOrEqual(budget);
    }
  });
  it('the validator refuses flags too close together, and a bonus flag without its green', () => {
    const hole = MEDIUM_HOLES[0],
      course = buildCourse(hole),
      near: HoleFlag = { ...hole.flags![1], pin: { x: hole.pin.x + 5, z: hole.pin.z } , green: { x: hole.pin.x + 5, z: hole.pin.z, rx: 5, rz: 5 } };
    const bad: Hole = { ...hole, flags: [hole.flags![0], near, hole.flags![2]] };
    expect(flagIssues(bad, course).length).toBeGreaterThan(0);
    const raw = JSON.parse(readFileSync(resolve(dir, 'hole1.json'), 'utf8'));
    delete raw.flags[1].green;
    expect(() => parseHole(raw, 'hole1')).toThrow();
  });
});

describe('the bot (M0 evidence: tests/sim/mediumBot.ts)', () => {
  it('pars each Home flag at least half the time (hole 1, a par 3 for two wedges, is the tight one)', () => {
    const n = 6;
    MEDIUM_HOLES.forEach((hole, i) => {
      let made = 0;
      for (let seed = 1; seed <= n; seed++) {
        const r = playMediumHole(seed, i, 'home');
        expect(r.stuck).toBe(false);
        if (r.result?.flagId === 'home' && r.result.won) made++;
      }
      expect(made, `hole ${hole.number}: Home parred ${made}/${n}`).toBeGreaterThanOrEqual(n / 2);
    });
  }, 600_000);
  it('the same seed plays the same round (the same state at the end)', () => {
    const a = playMediumHole(7, 1, 'gold'),
      b = playMediumHole(7, 1, 'gold');
    expect(a.final).toBe(b.final);
    expect(playMediumHole(8, 1, 'gold').final).not.toBe(a.final);
  }, 120_000);
});
