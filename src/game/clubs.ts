// Clubs Driver to Sand Wedge plus Putter, the shot a swing makes with each, and how a
// missed accuracy tap becomes hook or slice. No browser in here.
import { CONFIG, DEG } from '../config';
import { SURFACES, type Launch } from './ball';
import type { Surface } from './types';

export interface Club {
  id: string;
  name: string;
  /** Target carry in metres; 0 for the putter. */
  carry: number;
  /** Ball speed (m/s), launch angle (degrees) and backspin (rpm) for a full swing. */
  ballSpeed: number;
  launchDeg: number;
  backspinRpm: number;
  /** Tour average for reference (ball speed m/s, launch, spin); not used in play. */
  tour: { ballSpeed: number; launchDeg: number; backspinRpm: number } | null;
  /** Medium Golf's shot shapes (design 3.2): the punch (low) and the flop (high), each its own
   * carry, ball speed, launch and spin; none for the classic clubs and the putter. */
  shapes?: Record<Exclude<ShotShape, 'full'>, ShapeSpec>;
}

/** A shot's shape: a full swing, a punch (launch -40 %, carry -20 %, runs out) or a flop
 * (launch +50 %, carry -25 %, lands soft). Medium Golf only. */
export type ShotShape = 'full' | 'punch' | 'flop';
export const SHOT_SHAPES: readonly ShotShape[] = ['full', 'punch', 'flop'];
export interface ShapeSpec {
  carry: number;
  ballSpeed: number;
  launchDeg: number;
  backspinRpm: number;
}

const tour = (mph: number, launchDeg: number, backspinRpm: number) => ({
  ballSpeed: mph * CONFIG.mphToMs,
  launchDeg,
  backspinRpm,
});

export const CLUBS: Club[] = CONFIG.clubs.map(c => ({
  id: c.id,
  name: c.name,
  carry: c.carry,
  ballSpeed: c.ballSpeed,
  launchDeg: c.launchDeg,
  backspinRpm: c.backspinRpm,
  tour: c.tour ? tour(c.tour[0], c.tour[1], c.tour[2]) : null,
}));
/** Medium Golf's stubby bag (config medium.clubs, design 3.2): carries 110 m down to 20 m, each
 * with a punch and a flop. The classic table (CLUBS) stays as it was for Casual, Real, Arcade
 * and the golden tests. */
export const MEDIUM_CLUBS: Club[] = CONFIG.medium.clubs.map(c => ({
  id: c.id,
  name: c.name,
  carry: c.carry,
  ballSpeed: c.ballSpeed,
  launchDeg: c.launchDeg,
  backspinRpm: c.backspinRpm,
  tour: null,
  ...(c.punch && c.flop ? { shapes: { punch: { ...c.punch }, flop: { ...c.flop } } } : {}),
}));
/** Every club by id (both tables; they share the putter). */
export const CLUB_BY_ID: Record<string, Club> = Object.fromEntries([...MEDIUM_CLUBS, ...CLUBS].map(c => [c.id, c]));

/** A club and its shape as one key ("m6i:flop"; the full swing is the club's id alone): the
 * preview caches its runs by it, and shotParams and the accuracy read it. */
export function clubKey(id: string, shape: ShotShape = 'full'): string {
  return shape === 'full' ? id : `${id}:${shape}`;
}
const baseId = (key: string): string => key.split(':')[0];

/** A club as a shot shape plays it: its carry, speed, launch and spin (the full swing, or the
 * club itself when it has no such shape). */
export function shaped(club: Club, shape: ShotShape = 'full'): Club {
  const s = shape === 'full' ? null : club.shapes?.[shape];
  return s ? { ...club, carry: s.carry, ballSpeed: s.ballSpeed, launchDeg: s.launchDeg, backspinRpm: s.backspinRpm } : club;
}

const SHOT = CONFIG.shot;
const LIES: Record<string, { speed: number; spin: number }> = CONFIG.lies;
const SIDE_SPIN = SHOT.sideSpinDegPerMiss * DEG;
const YAW_PER_MISS = SHOT.yawDegPerMiss * DEG;
const PUTT_YAW_PER_MISS = SHOT.putterYawDegPerMiss * DEG;
const POWER_EXPONENT = SHOT.powerExponent;
const clampShot = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export interface ShotInput {
  clubId: string;
  /** 0 to 1.1 (over 1 is an overswing). */
  power?: number;
  /** -1 to 1: negative hooks/draws, positive slices/fades. */
  accuracy?: number;
  lie?: Surface;
  aimYaw?: number;
  /** A putt's roll (m) at 100 % on flat green; default shot.putterMaxDistance (20 m). */
  putterRange?: number;
  /** Lie overrides (a difficulty's feel), e.g. { rough: { speed: 0.92, spin: 0.7 } }. */
  lies?: LieOverrides;
  /** Medium Golf: the shot's shape (default full). */
  shape?: ShotShape;
}

/** Per-lie launch speed and spin factors overriding CONFIG.lies. */
export type LieOverrides = Partial<Record<string, { speed: number; spin: number }>>;

/** The launch a swing makes: ball speed, angles and spin from club, power, accuracy and lie. */
export function shotParams({ clubId: key, power = 1, accuracy = 0, lie = 'fairway', aimYaw = 0, putterRange = SHOT.putterMaxDistance, lies, shape: asked }: ShotInput): Required<Launch> {
  const [clubId, suffix] = key.split(':'),
    shape = asked ?? (suffix as ShotShape | undefined),
    base = CLUB_BY_ID[clubId];
  if (!base) throw Error(`Unknown club: ${clubId}`);
  const club = shape && shape !== 'full' ? shaped(base, shape) : base;
  const p = clampShot(power, 0, SHOT.maxPower),
    miss = clampShot(accuracy, -1, 1) * (1 + SHOT.overswingMiss * Math.max(0, p - 1)),
    lieMod = lies?.[lie] || LIES[lie] || LIES.fairway;
  if (club.id === 'putter')
    return {
      speed: Math.sqrt(2 * SURFACES.green.rollDecel * putterRange) * Math.sqrt(p) * (lie === 'green' ? 1 : lieMod.speed),
      launchAngle: 0,
      yaw: aimYaw + miss * PUTT_YAW_PER_MISS,
      backspinRpm: 0,
      sidespinRpm: 0,
    };
  const curve = p ** +POWER_EXPONENT,
    backspin = club.backspinRpm * lieMod.spin * (0.5 + 0.5 * curve),
    tilt = clampShot(miss * SIDE_SPIN, -SHOT.maxSideSpinDeg * DEG, SHOT.maxSideSpinDeg * DEG);
  return {
    speed: club.ballSpeed * curve * lieMod.speed,
    launchAngle: club.launchDeg * DEG,
    yaw: aimYaw + miss * YAW_PER_MISS,
    backspinRpm: backspin,
    sidespinRpm: backspin * Math.tan(tilt),
  };
}

const putterOf = (clubs: readonly Club[]): number => clubs.findIndex(c => c.id === 'putter');
/** Lies the putter is picked from when the ball is just off the green (fringe or fairway). */
const PUTT_FROM: ReadonlySet<Surface> = new Set<Surface>(['fairway', 'tee', 'rough']);

/**
 * The club the game picks: the putter on the green, and just off it (within
 * flow.autoPutterFringe metres of the green's edge, from the fairway or fringe); else the
 * shortest club that reaches. offGreen is metres outside the green's edge (Infinity: unknown).
 */
export function autoClubIndex(lie: Surface, distance: number, offGreen = Infinity, clubs: readonly Club[] = CLUBS): number {
  const putter = putterOf(clubs);
  if (lie === 'green') return putter;
  if (PUTT_FROM.has(lie) && offGreen <= CONFIG.flow.autoPutterFringe) return putter;
  const full = clubs.filter(c => c.carry > 0);
  // (a bag with no full club left, Medium Golf's after the wedge breaks: the putter)
  if (!full.length) return putter;
  let pick = full[0];
  for (const c of full) if (c.carry >= distance * CONFIG.flow.autoClubCarryFactor) pick = c;
  return clubs.indexOf(pick);
}

// ---- Accuracy ---------------------------------------------------------------------------

const ACC = CONFIG.accuracy;
const CLUB_FACTOR: Record<string, number> = ACC.clubFactor;
const LIE_FACTOR: Record<string, number> = ACC.lieFactor;

/**
 * Where the tap landed on the strip (-1 to 1, 0 dead centre) as the shot's accuracy: none
 * inside perfect, up to goodMaxMiss inside good, more beyond; scaled by club and lie.
 */
export function accuracyFromMarker(marker: number, clubId: string, lie: string): number {
  const a = Math.abs(marker),
    sign = Math.sign(marker);
  const miss =
    a <= ACC.perfect
      ? 0
      : a <= ACC.good
        ? ((a - ACC.perfect) / (ACC.good - ACC.perfect)) * ACC.goodMaxMiss
        : ACC.goodMaxMiss + ((a - ACC.good) / (1 - ACC.good)) * ACC.missRange;
  return sign * Math.min(ACC.maxMiss, miss * (CLUB_FACTOR[baseId(clubId)] ?? 1) * (LIE_FACTOR[lie] ?? 1));
}

/** The accuracy a good and a missed tap give, for the dispersion preview. */
export function accuracySpread(clubId: string, lie: string): { good: number; miss: number } {
  return { good: accuracyFromMarker(ACC.good, clubId, lie), miss: accuracyFromMarker(1, clubId, lie) };
}

/** The clubs that may be played from a lie: on the green the putter only (scope 3.1). */
export function allowedClubs(lie: Surface, clubs: readonly Club[] = CLUBS): number[] {
  return lie === 'green' ? [putterOf(clubs)] : clubs.map((_, i) => i);
}

/** The next club up (step -1) or down (step 1) the bag among those allowed from the lie. */
export function stepClub(index: number, step: number, lie: Surface, clubs: readonly Club[] = CLUBS): number {
  const allowed = allowedClubs(lie, clubs),
    at = allowed.indexOf(index);
  if (at < 0) return allowed[0];
  return allowed[(at + step + allowed.length) % allowed.length];
}
