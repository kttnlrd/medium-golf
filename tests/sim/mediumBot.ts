// Medium Golf's bot (M0): plays the fun test's holes through the pure session (no renderer, no
// browser) going for one chosen flag per hole, with the balance bot's competent but noisy
// swing (tests/sim/bot.ts COMPETENT). It reports where each hole ended: the flag sunk, the
// strokes against its target. Used by tests/unit/medium.test.ts (Home is parred
// reliably) and by the M0 evidence (how often each bonus flag is made at its target).
//
// The policy: aim at the chosen flag (the session aims straight at a bonus flag, round the
// fairway at Home); the club the session picks for the plays-as distance; power from that
// distance over the club's carry (noise on it), the tap near the centre (noise), a little aim
// noise; putts at the pin mark. On another flag's green it plays that flag (as a player would:
// the session targets the green the ball is on).
import { mulberry32, seededStreams, type Rng } from '../../src/game/rng';
import { Session } from '../../src/game/session';
import { MEDIUM_HOLES } from '../../src/game/holes/medium';
import type { FlagResult } from '../../src/game/medium';
import { SHOT_SHAPES, clubKey, type ShotShape } from '../../src/game/clubs';
import { bearing } from '../../src/game/math';
import { COMPETENT, type BotSkill } from './bot';

const STEP = 1 / 60;
/** A putt's strength over the pin mark's (which stops the ball at the hole's edge). */
const PAST = 1.15;

const gauss = (rng: Rng): number => {
  let u = 0,
    v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

/** The shot a player who reads the preview would choose: the club, shape and power whose
 * previewed rest (no trees or hazards in it, as on screen) is nearest the aim point (the pin, or
 * round a dogleg the session's aim), never resting in water, out of bounds or in sand if
 * anything else will do. */
const SAMPLES: [number, number][] = [
  [0.94, 0],
  [1.06, 0],
  [1, 0.026],
  [1, -0.026],
];

export function caddieShot(s: Session, shapes = true): { clubIndex: number; shape: ShotShape; power: number } {
  const from = s.ballPos,
    aim = s.aimAt,
    yaw = bearing(from, aim),
    want = s.playsAsToAim(),
    clubs = s.clubs;
  let best = { clubIndex: s.clubIndex, shape: `full` as ShotShape, power: Math.min(1, want / Math.max(1, s.club.carry)), cost: Infinity };
  clubs.forEach((c, i) => {
    // (a one-club bag plays every distance with it; a bigger bag skips the clubs far off it)
    if (!c.carry || (clubs.length > 2 && (c.carry < want * 0.6 || c.carry > want * 1.8 + 12))) return;
    for (const shape of shapes && c.shapes ? SHOT_SHAPES : ([`full`] as ShotShape[])) {
      for (let power = c.carry > want * 1.6 ? 0.1 : 0.4; power <= 1.0001; power += 0.03) {
        // robust to its own swing: the rest at this power and 6 % either side, and 1.5 degrees
        // either side, averaged (a shot that only works dead on, a lucky drop in the cup on the
        // landing, is not chosen)
        let cost = shape === `full` ? 0 : 0.5;
        for (const [k, dy] of SAMPLES) {
          const r = s.preview!.runShot(from, clubKey(c.id, shape), Math.min(1.05, power * k), 0, s.lie, yaw + dy),
            surf = s.course.surfaceAt(r.rest.x, r.rest.z),
            miss = Math.hypot(r.rest.x - aim.x, r.rest.z - aim.z);
          cost += (miss + (surf === `water` || surf === `ob` ? 60 : surf === `bunker` ? 8 : surf === `rough` ? 2 : 0)) / SAMPLES.length;
        }
        if (cost < best.cost) best = { clubIndex: i, shape, power, cost };
      }
    }
  });
  return best;
}

/** A putt from off the green (the fringe, the rough): the strength whose previewed rest is
 * nearest the hole (the green's pin mark assumes the green all the way). */
export function puttFromFringe(s: Session): number {
  const from = s.ballPos,
    yaw = bearing(from, s.pin);
  let best = s.putt?.pin ?? 0.5,
    bd = Infinity;
  for (let power = 0.1; power <= 1.1; power += 0.025) {
    const r = s.preview!.runShot(from, `putter`, power, 0, s.lie, yaw),
      d = Math.hypot(r.rest.x - s.pin.x, r.rest.z - s.pin.z);
    if (d < bd) ((bd = d), (best = power));
  }
  return best;
}

export interface HoleRun {
  hole: number;
  /** The flag gone for. */
  wanted: string;
  result: FlagResult | null;
  shots: number;
  stuck: boolean;
  /** The session at the end as JSON (ball, scores, prizes): the same seed must
   * give the same text. */
  final: string;
}

/** How the bot picks its full shots: `caddie` reads the preview (club, shape and power; shapes
 * off: full swings only), `simple` the balance bot's way (the session's club, power from the
 * plays-as distance over its carry). */
export type BotPolicy = `caddie` | `caddie-full` | `simple`;

/** Plays hole `index` (0-based) of the fun test once, going for flag `wanted`. */
export function playMediumHole(seed: number, index: number, wanted: string, skill: BotSkill = COMPETENT, policy: BotPolicy = `caddie`, maxSteps = 60 * 60 * 6, log?: (line: string) => void): HoleRun {
  const streams = seededStreams(seed),
    wind = streams(`wind`),
    rng = mulberry32((seed * 2654435761 + index * 97) >>> 0);
  const s = new Session({ difficulty: `medium`, holes: MEDIUM_HOLES, firstHole: index, random: { wind: () => wind, ball: streams(`ball`), entities: () => streams(`entities`) } });
  s.worldReady();
  s.start();
  let steps = 0,
    shots = 0,
    stuck = false,
    lastState = ``,
    stateSteps = 0;
  s.on(e => {
    if (e.type === `strike`) shots++;
  });
  const step = () => {
    s.update(STEP);
    steps++;
  };
  const swingTo = (power: number, tap: number) => {
    s.pressSwing();
    for (let n = 0; s.meter.state === `power` && s.meter.power < power && n < 1200; n++) step();
    s.releaseSwing();
    for (let n = 0; s.meter.state === `accuracy` && s.meter.marker < tap && n < 1200; n++) step();
    if (s.meter.state === `accuracy`) s.pressSwing();
  };
  while (steps < maxSteps) {
    const f = s.state;
    if (f !== lastState) {
      lastState = f;
      stateSteps = 0;
    } else if (++stateSteps > 60 * 120) {
      stuck = true;
      break;
    }
    if (f === `holed` || f === `card` || f === `finished` || f === `replay`) break;
    if (f === `loading`) s.worldReady();
    else if (f === `flyover` || f === `walk`) s.pressSwing();
    else if (f === `address` && s.meter.state === `idle`) {
      // go for the wanted flag unless the ball is on (or by) another flag's green
      const want = s.flags.findIndex(fl => fl.id === wanted);
      if (s.targetIndex !== want && !s.putting && s.lie !== `green`) s.cycleTarget(0, want);
      let power = 0;
      // a putt firm enough to finish a little past the hole (the pin mark dies at its edge)
      if (s.putting && s.lie === `green`) power = s.putt!.pin * PAST * (1 + gauss(rng) * skill.putt);
      else if (s.putting) power = puttFromFringe(s) * (1 + gauss(rng) * skill.putt);
      else if (policy === `simple`) power = Math.min(1, (s.playsAsToAim() / s.club.carry) * 0.97) * (1 + gauss(rng) * skill.power);
      else {
        const pick = caddieShot(s, policy === `caddie`);
        for (let k = 0; s.clubIndex !== pick.clubIndex && k < 12; k++) s.changeClub(1);
        if (pick.shape !== s.shape) s.setShape(pick.shape);
        s.yaw = bearing(s.ballPos, s.aimAt);
        power = pick.power * (1 + gauss(rng) * skill.power);
      }
      if (!s.putting) s.yaw += (gauss(rng) * skill.aim * Math.PI) / 180;
      if (log) {
        const p = s.ballPos;
        log(`  ${s.stroke}: (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) ${s.lie} -> ${s.targetFlag.id} ${s.distToPin().toFixed(1)} m (plays ${s.playsAsToPin().toFixed(0)}) ${s.club.id}${s.shape === `full` ? `` : `:${s.shape}`} power ${power.toFixed(2)}${s.putting ? `` : (() => { const r = s.preview!.runShot(p, s.clubKey, Math.min(1.05, power), 0, s.lie, s.yaw); return ` pred (${r.rest.x.toFixed(1)}, ${r.rest.z.toFixed(1)}) land (${r.land?.x.toFixed(1)}, ${r.land?.z.toFixed(1)})`; })()}`);
      }
      swingTo(Math.max(0.035, Math.min(1.05, power)), gauss(rng) * skill.tap);
    }
    step();
  }
  const b = s.ball?.position,
    final = JSON.stringify({ state: s.state, ball: b ? [b.x, b.y, b.z] : null, scores: s.scores, medium: s.medium, steps });
  return { hole: index + 1, wanted, result: s.lastFlag, shots, stuck, final };
}

export interface FlagStats {
  hole: number;
  flag: string;
  tier: string;
  target: number;
  tries: number;
  /** Sunk this flag at or under its target. */
  made: number;
  /** The hole ended at this flag (any score). */
  sunk: number;
  /** Ended at another flag instead (bailed or rolled onto another green). */
  elsewhere: number;
  meanStrokes: number;
  stuck: number;
}

/** Goes for each flag of each hole `n` times (seeds 1..n) and counts. */
export function flagSweep(n: number, skill: BotSkill = COMPETENT, policy: BotPolicy = `caddie`, only?: string): FlagStats[] {
  const out: FlagStats[] = [];
  MEDIUM_HOLES.forEach((hole, index) => {
    for (const flag of hole.flags ?? []) {
      if (only && flag.id !== only) continue;
      const st: FlagStats = { hole: hole.number, flag: flag.id, tier: flag.tier, target: flag.target, tries: n, made: 0, sunk: 0, elsewhere: 0, meanStrokes: 0, stuck: 0 };
      let strokes = 0;
      for (let seed = 1; seed <= n; seed++) {
        const r = playMediumHole(seed, index, flag.id, skill, policy);
        if (r.stuck || !r.result) {
          st.stuck++;
          continue;
        }
        strokes += r.result.strokes;
        if (r.result.flagId === flag.id) {
          st.sunk++;
          if (r.result.won) st.made++;
        } else st.elsewhere++;
      }
      st.meanStrokes = Math.round((strokes / Math.max(1, n - st.stuck)) * 100) / 100;
      out.push(st);
    }
  });
  return out;
}
