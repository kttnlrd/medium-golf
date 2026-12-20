// Medium Golf's run bot: plays whole roguelike runs (game/rogue.ts) through the pure session
// (no renderer, no browser) with the balance bot's competent, noisy swing. It goes for the Home
// flag, reads the preview for its wedge shots (mediumBot.ts caddieShot) and picks power-ups by
// a fixed priority (New Club first when the wedge is low). It reports each hole (strokes, the
// net after targets, targets hit, the wedge's durability, the picks) and how the run ended.
// Used by tests/unit/rogueBot.test.ts and tests/sim/rogue.report.ts (npm run rogue:report).
import { mulberry32, seededStreams, type Rng } from '../../src/game/rng';
import { Session } from '../../src/game/session';
import { MEDIUM_HOLES } from '../../src/game/holes/medium';
import { bearing } from '../../src/game/math';
import { durabilityOf, toPar, type PowerId } from '../../src/game/rogue';
import { COMPETENT, type BotSkill } from './bot';
import { caddieShot, puttFromFringe } from './mediumBot';

const STEP = 1 / 60;
const PAST = 1.15;

const gauss = (rng: Rng): number => {
  let u = 0,
    v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

/** The bot's taste in power-ups, best first (New Club jumps the queue when the wedge is low). */
const PRIORITY: PowerId[] = [`head-start`, `bullseye`, `magnet`, `fresh-grips`, `mulligan`, `calm`, `double-power`, `new-club`];

export interface RogueHole {
  hole: number;
  lap: number;
  par: number;
  strokes: number;
  net: number;
  targetsHit: number;
  /** The wedge after the hole (0: broken). */
  wedge: number;
  /** The run to par after the hole. */
  toPar: number;
  picked: PowerId[];
  flag: string | null;
  water: number;
}

export interface RogueRun {
  seed: number;
  holes: RogueHole[];
  /** Holes finished before the run was lost (or the cap). */
  survived: number;
  lost: boolean;
  wedgesBroken: number;
  stuck: boolean;
}

/** Plays one run from hole 1 until it is lost or `maxHoles` are done. */
export function playRogueRun(seed: number, maxHoles = 12, skill: BotSkill = COMPETENT, opts: { simple?: boolean } = {}): RogueRun {
  const streams = seededStreams(seed),
    wind = streams(`wind`),
    rng = mulberry32((seed * 2654435761 + 17) >>> 0);
  const s = new Session({ difficulty: `medium`, holes: MEDIUM_HOLES, random: { wind: () => wind, ball: streams(`ball`), entities: () => streams(`entities`) } });
  s.setArcade({ seed });
  s.worldReady();
  s.start();
  const run: RogueRun = { seed, holes: [], survived: 0, lost: false, wedgesBroken: 0, stuck: false };
  let water = 0,
    steps = 0,
    lastState = ``,
    stateSteps = 0;
  s.on(e => {
    if (e.type === `banner` && /^Water/.test(e.text)) water++;
    if (e.type === `banner` && /broke!$/.test(e.text)) run.wedgesBroken++;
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
  while (run.holes.length < maxHoles && steps < 60 * 60 * 60 * maxHoles) {
    const f = s.state;
    if (f !== lastState) {
      lastState = f;
      stateSteps = 0;
    } else if (++stateSteps > 60 * 180) {
      run.stuck = true;
      break;
    }
    if (f === `card` || f === `finished`) {
      const r = s.rogue!,
        last = r.last!,
        picked: PowerId[] = [];
      run.holes.push({
        hole: s.holeIndex + 1,
        lap: r.lap,
        par: last.par,
        strokes: last.strokes,
        net: last.net,
        targetsHit: r.hit.length,
        wedge: Math.round(durabilityOf(r, `wedge`) * (r.bag.length ? 1 : 0)),
        toPar: toPar(r),
        picked,
        flag: s.lastFlag?.flagId ?? null,
        water,
      });
      water = 0;
      if (r.status === `over`) {
        run.lost = true;
        break;
      }
      run.survived = run.holes.length;
      // the picks: New Club first when the wedge is low or gone, else by priority
      while (s.rogue?.offers && s.state === `card`) {
        const o = s.rogue.offers,
          low = !s.rogue.bag.length || durabilityOf(s.rogue, `wedge`) <= 40,
          order = low ? [`new-club` as PowerId, ...PRIORITY] : PRIORITY,
          i = o.indexOf(order.find(p => o.includes(p))!);
        picked.push(o[i]);
        s.roguePick(i);
      }
      if (s.state === `card`) s.pressSwing();
      continue;
    }
    if (f === `loading`) s.worldReady();
    else if (f === `flyover` || f === `walk` || f === `replay` || f === `holed`) s.pressSwing();
    else if (f === `address` && s.meter.state === `idle`) {
      if (s.targetIndex !== 0 && !s.putting && s.lie !== `green`) s.cycleTarget(0, 0);
      let power: number;
      if (s.putting && s.lie === `green`) power = s.putt!.pin * PAST * (1 + gauss(rng) * skill.putt);
      else if (s.putting) power = puttFromFringe(s) * (1 + gauss(rng) * skill.putt);
      else if (opts.simple) power = Math.min(1, (s.playsAsToAim() / s.club.carry) * 0.97) * (1 + gauss(rng) * skill.power);
      else {
        const pick = caddieShot(s);
        if (pick.shape !== s.shape) s.setShape(pick.shape);
        s.yaw = bearing(s.ballPos, s.aimAt);
        power = pick.power * (1 + gauss(rng) * skill.power);
      }
      if (!s.putting) s.yaw += (gauss(rng) * skill.aim * Math.PI) / 180;
      swingTo(Math.max(0.035, Math.min(1.05, power)), gauss(rng) * skill.tap);
    }
    step();
  }
  if (!run.lost) run.survived = run.holes.length;
  return run;
}

export interface RogueSweep {
  runs: number;
  /** Mean and median holes survived (capped runs count their cap). */
  meanSurvived: number;
  medianSurvived: number;
  /** Share of runs still going at the cap. */
  reachedCap: number;
  /** Per hole number (1..3): mean strokes, mean net, share parred or better. */
  perHole: { hole: number; par: number; plays: number; meanStrokes: number; meanNet: number; parOrBetter: number; targetsPerHole: number; waterPerHole: number }[];
  wedgesBroken: number;
  /** The wedge's durability after each hole of a run, averaged over the runs still going. */
  wedgeCurve: number[];
  stuck: number;
}

export function rogueSweep(seeds: number[], maxHoles = 12, skill: BotSkill = COMPETENT, opts: { simple?: boolean } = {}): RogueSweep {
  const runs = seeds.map(seed => playRogueRun(seed, maxHoles, skill, opts)),
    survived = runs.map(r => r.survived).sort((a, b) => a - b),
    all = runs.flatMap(r => r.holes),
    perHole = MEDIUM_HOLES.map(x => x.number).map(h => {
      const hs = all.filter(x => x.hole === h),
        n = Math.max(1, hs.length),
        mean = (f: (x: (typeof hs)[number]) => number) => Math.round((hs.reduce((a, x) => a + f(x), 0) / n) * 100) / 100;
      return { hole: h, par: hs[0]?.par ?? 0, plays: hs.length, meanStrokes: mean(x => x.strokes), meanNet: mean(x => x.net), parOrBetter: mean(x => (x.net <= x.par ? 1 : 0)), targetsPerHole: mean(x => x.targetsHit), waterPerHole: mean(x => x.water) };
    }),
    wedgeCurve = Array.from({ length: maxHoles }, (_, i) => {
      const at = runs.filter(r => r.holes[i]).map(r => r.holes[i].wedge);
      return at.length ? Math.round(at.reduce((a, b) => a + b, 0) / at.length) : NaN;
    });
  return {
    runs: runs.length,
    meanSurvived: Math.round((survived.reduce((a, b) => a + b, 0) / runs.length) * 100) / 100,
    medianSurvived: survived[Math.floor(survived.length / 2)],
    reachedCap: Math.round((runs.filter(r => !r.lost).length / runs.length) * 100) / 100,
    perHole,
    wedgesBroken: runs.reduce((a, r) => a + r.wedgesBroken, 0),
    wedgeCurve,
    stuck: runs.filter(r => r.stuck).length,
  };
}
