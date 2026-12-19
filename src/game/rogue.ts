// Medium Golf's roguelike run: an endless loop of the island holes. You lose when the run's
// score is over par at the end of a hole. Targets on the course take a stroke off when the
// ball hits them; clubs wear with every swing, spray wider as they wear and break at 0 (there
// is no repair); after each hole you pick one of three power-ups. Each lap round the holes
// leaves less rough inside the shore. The bag is one wedge (and the putter, which never wears):
// when the wedge is worn low or broken, New Club is always among the picks; with no wedge the
// hole is putted. A bonus flag sunk within its target pays an extra pick. Pure: every function returns a new state. No browser.
import { CONFIG } from '../config';
import { mulberry32 } from './rng';
import type { Club } from './clubs';
import type { Course, Hole, XYZ } from './types';

const R = CONFIG.medium.rogue;

export type PowerId = 'head-start' | 'double-power' | 'new-club' | 'magnet' | 'calm' | 'fresh-grips' | 'bullseye' | 'mulligan';
export interface Power {
  id: PowerId;
  name: string;
  text: string;
}
export const POWERS: readonly Power[] = [
  { id: `head-start`, name: `Head Start`, text: `Start the next hole one stroke under.` },
  { id: `double-power`, name: `Double Power`, text: `Every club hits twice as far on the next hole.` },
  { id: `new-club`, name: `New Club`, text: `A brand new wedge: the old one goes in the bin.` },
  { id: `magnet`, name: `Magnet Hole`, text: `The cups pull the ball in on the next hole.` },
  { id: `calm`, name: `Dead Calm`, text: `No wind on the next hole.` },
  { id: `fresh-grips`, name: `Fresh Grips`, text: `Clubs do not wear and hit dead straight on the next hole.` },
  { id: `bullseye`, name: `Bullseye`, text: `Targets take two strokes off on the next hole.` },
  { id: `mulligan`, name: `Mulligan`, text: `Your first ball in the water on the next hole costs no penalty.` },
];
export const POWER_BY_ID = Object.fromEntries(POWERS.map(p => [p.id, p])) as Record<PowerId, Power>;

export interface RogueClub {
  id: string;
  /** 100 new, 0 broken (a broken club is out of the bag). */
  durability: number;
}

export interface RogueState {
  seed: number;
  /** Times round the holes so far (0 on the first lap). */
  lap: number;
  /** Holes finished. */
  holes: number;
  /** The run's strokes (targets and Head Start taken off) and par. */
  strokes: number;
  par: number;
  bag: RogueClub[];
  /** Power-ups in play on this hole, and picked for the next. */
  active: PowerId[];
  next: PowerId[];
  /** The pick on offer after a hole (null: none). */
  offers: PowerId[] | null;
  /** Picks left from the offers (1, more with a bonus flag's prize). */
  picks: number;
  /** Strokes taken off this hole (targets hit, Head Start). */
  credit: number;
  /** The targets hit on this hole (their indexes). */
  hit: number[];
  mulliganUsed: boolean;
  status: 'playing' | 'over';
  /** Random draws taken (the run's stream). */
  rolls: number;
  /** The last hole's line for the card. */
  last: { strokes: number; net: number; par: number } | null;
}

export function createRogue(seed: number, clubs: readonly Club[]): RogueState {
  return {
    seed: seed >>> 0,
    lap: 0,
    holes: 0,
    strokes: 0,
    par: 0,
    bag: clubs.filter(c => c.id !== `putter`).map(c => ({ id: c.id, durability: 100 })),
    active: [],
    next: [],
    offers: null,
    picks: 0,
    credit: 0,
    hit: [],
    mulliganUsed: false,
    status: `playing`,
    rolls: 0,
    last: null,
  };
}

const copy = (s: RogueState): RogueState => ({ ...s, bag: s.bag.map(c => ({ ...c })), active: [...s.active], next: [...s.next], offers: s.offers ? [...s.offers] : null, hit: [...s.hit] });

/** A copy of the run, safe to keep (a save) or hand back. */
export const copyRogue = copy;

/** A saved run read back (game/save.ts): every field checked; null when any does not hold up
 * (a half-read run is worse than none). */
export function parseRogue(v: unknown): RogueState | null {
  if (typeof v !== `object` || v === null || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>,
    n = (x: unknown): x is number => typeof x === `number` && Number.isInteger(x) && x >= 0 && x < 1e9,
    powers = (x: unknown): x is PowerId[] => Array.isArray(x) && x.length <= POWERS.length * 2 && x.every(p => p in POWER_BY_ID);
  if (!n(o.seed) || !n(o.lap) || !n(o.holes) || !n(o.strokes) || !n(o.par) || !n(o.picks) || !n(o.credit) || !n(o.rolls)) return null;
  if (!Array.isArray(o.bag) || o.bag.length > 4 || !o.bag.every(c => typeof c === `object` && c && typeof (c as RogueClub).id === `string` && Number.isFinite((c as RogueClub).durability) && (c as RogueClub).durability >= 0 && (c as RogueClub).durability <= 100)) return null;
  if (!powers(o.active) || !powers(o.next) || !(o.offers === null || powers(o.offers))) return null;
  if (!Array.isArray(o.hit) || !o.hit.every(n) || typeof o.mulliganUsed !== `boolean` || (o.status !== `playing` && o.status !== `over`)) return null;
  const last = o.last as Record<string, unknown> | null;
  if (!(last === null || (typeof last === `object` && n(last.strokes) && n(last.net) && n(last.par)))) return null;
  return copy({ seed: o.seed, lap: o.lap, holes: o.holes, strokes: o.strokes, par: o.par, bag: (o.bag as RogueClub[]).map(c => ({ id: c.id, durability: c.durability })), active: o.active, next: o.next, offers: o.offers as PowerId[] | null, picks: o.picks, credit: o.credit, hit: o.hit as number[], mulliganUsed: o.mulliganUsed, status: o.status, rolls: o.rolls, last: last ? { strokes: last.strokes as number, net: last.net as number, par: last.par as number } : null });
}

export const has = (s: RogueState | null | undefined, p: PowerId): boolean => !!s && s.active.includes(p);

/** The run's score against par: 0 level, negative under. */
export const toPar = (s: RogueState): number => s.strokes - s.par;
export function toParText(n: number): string {
  return n === 0 ? `Level par` : n < 0 ? `${-n} under` : `${n} over`;
}

/** A hole begins: the picks made for it come into play. */
export function beginHole(s0: RogueState): RogueState {
  const s = copy(s0);
  s.active = s.next;
  s.next = [];
  s.credit = s.active.includes(`head-start`) ? 1 : 0;
  s.hit = [];
  s.mulliganUsed = false;
  s.offers = null;
  s.picks = 0;
  return s;
}

/** The ball hit target `index`: a stroke off (two with Bullseye). Null if already hit. */
export function hitTarget(s0: RogueState, index: number): RogueState | null {
  if (s0.hit.includes(index)) return null;
  const s = copy(s0);
  s.hit.push(index);
  s.credit += s.active.includes(`bullseye`) ? 2 : 1;
  return s;
}

/** A hole's score with its credit taken off (never under 1). */
export const netStrokes = (s: RogueState, strokes: number): number => Math.max(1, strokes - s.credit);

/** The hole is done in `strokes` (penalties counted, credit not yet taken off): the run's
 * score; over par the run is over, else three power-ups are offered, `1 + extraPicks` of them
 * to take (New Club always among them when the wedge is low or gone). */
export function finishHole(s0: RogueState, strokes: number, par: number, extraPicks = 0): RogueState {
  const s = copy(s0),
    net = netStrokes(s, strokes);
  s.strokes += net;
  s.par += par;
  s.holes += 1;
  s.last = { strokes, net, par };
  if (s.strokes > s.par) {
    s.status = `over`;
    s.offers = null;
    s.picks = 0;
    return s;
  }
  const rng = mulberry32((s.seed + 7919 * (s.rolls + 1)) >>> 0),
    pool = POWERS.map(p => p.id),
    offers: PowerId[] = [];
  s.rolls += 1;
  while (offers.length < R.offers && pool.length) offers.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  if (needsClub(s) && !offers.includes(`new-club`)) offers[Math.floor(rng() * offers.length)] = `new-club`;
  s.offers = offers;
  s.picks = Math.min(offers.length, 1 + Math.max(0, extraPicks));
  return s;
}

/** The wedge is worn to medium.rogue.newClubAt or less, or broken. */
export function needsClub(s: RogueState): boolean {
  return !s.bag.length || s.bag.some(c => c.durability <= R.newClubAt);
}

/** Takes offer `index`: New Club acts at once, the rest play on the next hole. The offers stay
 * open (less the one taken) while picks are left. Out of range: the offers close. */
export function pickPower(s0: RogueState, index: number, clubs: readonly Club[]): RogueState {
  const s = copy(s0),
    p = s.offers?.[index];
  if (!p) {
    s.offers = null;
    s.picks = 0;
    return s;
  }
  s.picks -= 1;
  s.offers = s.picks > 0 ? s.offers!.filter((_, i) => i !== index) : null;
  if (!s.offers?.length) {
    s.offers = null;
    s.picks = 0;
  }
  if (p === `new-club`) {
    // a broken club comes back first (the longest), else the most worn is made new
    const missing = clubs.find(c => c.id !== `putter` && !s.bag.some(b => b.id === c.id));
    if (missing) {
      s.bag.push({ id: missing.id, durability: 100 });
      s.bag.sort((a, b) => clubs.findIndex(c => c.id === a.id) - clubs.findIndex(c => c.id === b.id));
    } else if (s.bag.length) s.bag.reduce((w, c) => (c.durability < w.durability ? c : w)).durability = 100;
  } else s.next.push(p);
  return s;
}

/** The hole after this one: round to the first again after the last, a lap on. */
export function advance(s0: RogueState, holeIndex: number, holeCount: number): { state: RogueState; index: number; lapped: boolean } {
  const lapped = holeIndex + 1 >= holeCount,
    s = copy(s0);
  if (lapped) s.lap += 1;
  return { state: s, index: lapped ? 0 : holeIndex + 1, lapped };
}

export interface WearResult {
  state: RogueState;
  lost: number;
  durability: number;
  broke: boolean;
}

/** A swing of club `id` wears it (not the putter, not with Fresh Grips): more for a mishit or
 * out of sand. At 0 it breaks and leaves the bag. */
export function wearClub(s0: RogueState, id: string, opts: { mishit?: boolean; bunker?: boolean } = {}): WearResult {
  const i = s0.bag.findIndex(c => c.id === id);
  if (i < 0 || s0.active.includes(`fresh-grips`)) return { state: s0, lost: 0, durability: i < 0 ? 0 : s0.bag[i].durability, broke: false };
  const s = copy(s0),
    lost = R.wear.swing + (opts.mishit ? R.wear.mishit : 0) + (opts.bunker ? R.wear.bunker : 0),
    durability = Math.max(0, s.bag[i].durability - lost),
    broke = durability <= 0;
  if (broke) s.bag.splice(i, 1);
  else s.bag[i].durability = durability;
  return { state: s, lost, durability, broke };
}

/** A club's durability (the putter and a club not in the run: 100). */
export function durabilityOf(s: RogueState | null | undefined, id: string): number {
  return s?.bag.find(c => c.id === id)?.durability ?? 100;
}

/** The widest a worn club sprays, in radians either side of the aim: none when new, growing
 * faster as it nears breaking. */
export function spray(durability: number): number {
  const w = 1 - Math.max(0, Math.min(100, durability)) / 100;
  return ((R.sprayDeg * Math.PI) / 180) * w * w;
}

/** The clubs still in the bag (the putter always), in the table's order. */
export function clubsInBag(s: RogueState, all: readonly Club[]): Club[] {
  return all.filter(c => c.id === `putter` || s.bag.some(b => b.id === c.id));
}

/** A hole as lap `lap` plays it: less rough inside the shore each lap (never under the least). */
export function holeForLap(hole: Hole, lap: number): Hole {
  if (!hole.island || lap <= 0) return hole;
  return { ...hole, island: { rough: Math.max(R.minRough, hole.island.rough - lap * R.roughPerLap) } };
}

export interface Target extends XYZ {
  /** The disc's radius (m). */
  r: number;
}

/** The hole's targets: discs on posts, placed from the hole's seed on dry rough or fairway,
 * clear of the tee, the cups, the trees and each other, each in reach (targetInReach). */
export function targetsFor(course: Course): Target[] {
  const hole = course.hole,
    b = hole.bounds,
    rng = mulberry32((hole.seed * 31 + 4242) >>> 0),
    cups = [hole.pin, ...(hole.flags ?? []).map(f => f.pin)],
    out: Target[] = [];
  for (let tries = 0; out.length < R.targets.count && tries < 600; tries++) {
    const x = b.minX + rng() * (b.maxX - b.minX),
      z = b.minZ + rng() * (b.maxZ - b.minZ),
      s = course.surfaceAt(x, z);
    if (s !== `rough` && s !== `fairway`) continue;
    if (course.shoreDist && course.shoreDist(x, z) > -R.targets.shoreClear) continue;
    if (Math.hypot(x - hole.tee.x, z - hole.tee.z) < R.targets.teeClear) continue;
    if (cups.some(c => Math.hypot(x - c.x, z - c.z) < R.targets.cupClear)) continue;
    if (out.some(t => Math.hypot(x - t.x, z - t.z) < R.targets.apart)) continue;
    if (course.trees.some(t => Math.hypot(x - t.x, z - t.z) < t.canopy.radius + 1)) continue;
    if ((course.rocks ?? []).some(k => Math.hypot(x - k.x, z - k.z) < k.r + 2)) continue;
    if (!targetInReach(course, x, z)) continue;
    out.push({ x, z, y: course.heightAt(x, z) + R.targets.height, r: R.targets.radius });
  }
  return out;
}

/** Whether a target at (x, z) can be hit: within targets.reach of the tee or a point on the
 * fairway's line (a wedge, short of full), with no tree's canopy across the straight line. */
export function targetInReach(course: Course, x: number, z: number): boolean {
  const hole = course.hole;
  return [hole.tee, ...hole.fairway.points].some(p => {
    const dx = x - p.x,
      dz = z - p.z,
      len = Math.hypot(dx, dz);
    if (len > R.targets.reach) return false;
    return !course.trees.some(t => {
      const k = len > 0 ? Math.max(0, Math.min(1, ((t.x - p.x) * dx + (t.z - p.z) * dz) / (len * len))) : 0;
      return Math.hypot(p.x + dx * k - t.x, p.z + dz * k - t.z) < t.canopy.radius;
    });
  });
}

/** Whether the ball, moving from a to b this step, passed through the target's disc (a sphere
 * of its radius round its middle). */
export function hitsTarget(t: Target, a: XYZ, b: XYZ): boolean {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    l2 = dx * dx + dy * dy + dz * dz,
    k = l2 > 0 ? Math.max(0, Math.min(1, ((t.x - a.x) * dx + (t.y - a.y) * dy + (t.z - a.z) * dz) / l2)) : 0;
  return Math.hypot(a.x + dx * k - t.x, a.y + dy * k - t.y, a.z + dz * k - t.z) <= t.r;
}
