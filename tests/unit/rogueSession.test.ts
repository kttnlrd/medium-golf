// Medium Golf's run through the pure session (no browser): a ball through a target takes a
// stroke off, a wedge on its last swing breaks mid-hole, each power-up does what it says on the
// hole after the card, the third hole rolls round to the first with less rough, and a run
// saved mid-hole comes back as it was.
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../src/config';
import { seededStreams } from '../../src/game/rng';
import { Session, type SessionEvent } from '../../src/game/session';
import { MEDIUM_HOLES } from '../../src/game/holes/medium';
import { bearing } from '../../src/game/math';
import { durabilityOf, type PowerId, type RogueState } from '../../src/game/rogue';
import { validRound } from '../../src/game/save';

const STEP = 1 / 60,
  ROGUE = CONFIG.medium.rogue;

function make(seed = 3, opts: { testPutt?: number; testFlag?: string; holes?: typeof MEDIUM_HOLES } = {}): { s: Session; events: SessionEvent[] } {
  const streams = seededStreams(seed),
    wind = streams(`wind`);
  const s = new Session({ difficulty: `medium`, holes: MEDIUM_HOLES, random: { wind: () => wind, ball: streams(`ball`), entities: () => streams(`entities`) }, ...opts });
  const events: SessionEvent[] = [];
  s.on(e => events.push(e));
  s.setArcade({ seed });
  s.worldReady();
  s.start();
  return { s, events };
}

/** On to the next address (or the card): the flyover, the walk and the replay skipped. */
function toAddress(s: Session): string {
  for (let n = 0; n < 60 * 300; n++) {
    const f = s.state;
    if ((f === `address` && s.meter.state === `idle`) || f === `card` || f === `finished`) return f;
    if (f === `loading`) s.worldReady();
    else if (f === `flyover` || f === `walk` || f === `replay` || f === `holed`) s.pressSwing();
    s.update(STEP);
  }
  throw new Error(`stuck at ${s.state}`);
}

/** A swing at `power` with a perfect tap, aimed at the target flag unless `yaw` is given; the
 * ball's furthest point from the start while in the air comes back as the carry. */
function swing(s: Session, power: number, yaw?: number, track?: (p: { x: number; y: number; z: number }) => void): number {
  const from = { ...s.ballPos };
  s.yaw = yaw ?? bearing(s.ballPos, s.aimAt);
  s.pressSwing();
  for (let n = 0; s.meter.state === `power` && s.meter.power < power && n < 1200; n++) s.update(STEP);
  s.releaseSwing();
  for (let n = 0; s.meter.state === `accuracy` && s.meter.marker < 0 && n < 1200; n++) s.update(STEP);
  if (s.meter.state === `accuracy`) s.pressSwing();
  let carry = 0;
  for (let n = 0; n < 60 * 60; n++) {
    s.update(STEP);
    if (s.state === `flight`) {
      carry = Math.max(carry, Math.hypot(s.ballPos.x - from.x, s.ballPos.z - from.z));
      track?.({ ...s.ballPos });
    }
    if (![`swing`, `downswing`, `flight`, `rolling`, `settle`].includes(s.state)) break;
  }
  return carry;
}

const setRogue = (s: Session, r: RogueState): void => (s as unknown as { setRogue(r: RogueState): void }).setRogue(r);
const force = (s: Session, active: PowerId[]): void => setRogue(s, { ...s.rogue!, active });

/** At the card: `want` taken, then any picks left go to harmless ones. */
function pick(s: Session, want: PowerId): void {
  expect(s.state).toBe(`card`);
  setRogue(s, { ...s.rogue!, offers: [want, `fresh-grips`, `mulligan`] });
  s.roguePick(0);
  while (s.rogue?.offers && s.state === `card`) s.roguePick(0);
  if (s.state === `card`) s.pressSwing();
}

describe('the run in the session', () => {
  it('a ball through a target takes a stroke off the hole (Bullseye: two)', () => {
    // where a straight 70% wedge flies on the first hole
    const a = make();
    toAddress(a.s);
    const path: { x: number; y: number; z: number }[] = [];
    swing(a.s, 0.7, undefined, p => path.push(p));
    const mid = path[Math.floor(path.length / 2)];
    // the same swing with a target on that line
    for (const [powers, off] of [[[], 1], [[`bullseye`], 2]] as const) {
      const b = make();
      toAddress(b.s);
      force(b.s, [...powers]);
      b.s.targets = [{ ...mid, r: 1.5 }];
      swing(b.s, 0.7);
      expect(b.events.some(e => e.type === `rogueTarget`)).toBe(true);
      expect(b.s.rogue!.hit).toEqual([0]);
      expect(b.s.rogue!.credit).toBe(off);
    }
  });

  it('a wedge on its last swing breaks mid-hole: putter only after that, and the banner says so', () => {
    const { s, events } = make();
    toAddress(s);
    setRogue(s, { ...s.rogue!, bag: [{ id: `wedge`, durability: 1 }] });
    swing(s, 0.6);
    expect(events.some(e => e.type === `banner` && /broke!$/.test(e.text))).toBe(true);
    expect(s.rogue!.bag).toEqual([]);
    expect(s.clubs.map(c => c.id)).toEqual([`putter`]);
    expect(toAddress(s)).toBe(`address`);
    expect(s.club.id).toBe(`putter`);
  });

  it('Fresh Grips: the swing costs the wedge nothing; without it, it wears', () => {
    for (const grips of [true, false]) {
      const { s } = make();
      toAddress(s);
      if (grips) force(s, [`fresh-grips`]);
      swing(s, 0.7);
      expect(durabilityOf(s.rogue!, `wedge`) === 100).toBe(grips);
    }
  });

  it('Double Power: the same full swing carries about twice as far', () => {
    // on hole 1 with its hills, trees, rocks and props taken away and no wind: nothing the
    // longer ball meets cuts its carry short
    const level = [{ ...MEDIUM_HOLES[0], elevation: undefined, forest: { count: 0, thinRight: false }, rocks: [], entities: [] }, ...MEDIUM_HOLES.slice(1)];
    const carry = (powers: PowerId[]): number => {
      const { s } = make(3, { holes: level });
      toAddress(s);
      force(s, powers);
      Object.assign(s.wind, { x: 0, z: 0 }); // the ball holds this wind: no wind to bend the longer flight more
      return swing(s, 1, s.yaw);
    };
    const plain = carry([]),
      dbl = carry([`double-power`]);
    expect(plain).toBeGreaterThan(50);
    expect(dbl / plain).toBeGreaterThan(1.8);
    expect(dbl / plain).toBeLessThan(2.25);
  });

  it('Mulligan: the first ball in the water costs no penalty stroke', () => {
    const into = (powers: PowerId[]): { stroke: number; water: boolean } => {
      const { s, events } = make();
      toAddress(s);
      force(s, powers);
      // a full wedge sideways off the tee: off the island
      swing(s, 1, bearing(s.ballPos, s.aimAt) + Math.PI / 2);
      toAddress(s);
      return { stroke: s.stroke, water: events.some(e => e.type === `banner` && /^Water/.test(e.text)) };
    };
    const plain = into([]),
      free = into([`mulligan`]);
    expect(plain.water).toBe(true);
    expect(free.water).toBe(true);
    expect(plain.stroke).toBe(3);
    expect(free.stroke).toBe(2);
  });

  it('the card: Dead Calm, Magnet Hole and Head Start play on the next hole; the third rolls round to the first with less rough', () => {
    // a three-hole course, so the lap comes round after the third
    const { s } = make(5, { testPutt: 0.6, testFlag: `home`, holes: MEDIUM_HOLES.slice(0, 3) });
    const putt = (): void => {
      expect(toAddress(s)).toBe(`address`);
      swing(s, s.putt!.pin * 1.15);
      expect(toAddress(s)).toBe(`card`);
    };
    putt();
    pick(s, `calm`);
    toAddress(s);
    expect(s.holeIndex).toBe(1);
    expect(s.wind).toEqual({ x: 0, z: 0 });
    putt();
    pick(s, `magnet`);
    toAddress(s);
    expect(s.holeIndex).toBe(2);
    const inner = s as unknown as { ball: { cup: { radius: number } }; rules: { cup: { radius: number } } };
    expect(inner.ball.cup.radius).toBeCloseTo(inner.rules.cup.radius * ROGUE.magnet.radius, 6);
    putt();
    pick(s, `head-start`);
    toAddress(s);
    expect(s.holeIndex).toBe(0);
    expect(s.rogue!.lap).toBe(1);
    expect(s.hole.island!.rough).toBe(MEDIUM_HOLES[0].island!.rough - ROGUE.roughPerLap);
    expect(s.rogue!.credit).toBe(1);
    expect(s.rogue!.status).toBe(`playing`);
  });

  it('a run saved at address, a lap on, comes back as it was: the score, the bag, the powers, the hole and the ball', () => {
    // a lap on (rough down), a target hit and Bullseye this hole, the wedge worn, one swing played
    const a = make(9);
    toAddress(a.s);
    setRogue(a.s, { ...a.s.rogue!, lap: 1, holes: 3, strokes: 8, par: 9, bag: [{ id: `wedge`, durability: 57 }], active: [`bullseye`], hit: [1], credit: 2 });
    swing(a.s, 0.5);
    expect(toAddress(a.s)).toBe(`address`);
    const saved = validRound(JSON.parse(JSON.stringify({ ...a.s.roundState(), putts: [null, null, null], savedAt: 1 })));
    expect(saved).not.toBeNull();
    expect(saved!.rogue).toEqual(a.s.rogue);
    const b = make(1);
    toAddress(b.s);
    expect(b.s.resume(saved!)).toBe(true);
    expect(toAddress(b.s)).toBe(`address`);
    expect(b.s.rogue).toEqual(a.s.rogue);
    expect(b.s.hole.island!.rough).toBe(MEDIUM_HOLES[0].island!.rough - ROGUE.roughPerLap);
    expect(b.s.stroke).toBe(2);
    expect(b.s.ballPos.x).toBeCloseTo(a.s.ballPos.x, 3);
    expect(b.s.ballPos.z).toBeCloseTo(a.s.ballPos.z, 3);
    expect(b.s.club.id).toBe(a.s.club.id);
  });

  it('a Medium Golf round with no run, or a lost one, or a broken one, is not kept', () => {
    const { s } = make();
    toAddress(s);
    const round = { ...s.roundState()!, putts: [null, null, null], savedAt: 1 };
    expect(validRound(round)).not.toBeNull();
    expect(validRound({ ...round, rogue: undefined })).toBeNull();
    expect(validRound({ ...round, rogue: { ...round.rogue!, status: `over` } })).toBeNull();
    expect(validRound({ ...round, rogue: { ...round.rogue!, active: [`free-win`] } })).toBeNull();
    expect(validRound({ ...round, rogue: { ...round.rogue!, bag: [{ id: `wedge`, durability: 140 }] } })).toBeNull();
  });
});
