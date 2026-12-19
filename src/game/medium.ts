// Medium Golf's multi-flag hole: every hole has a Home flag and bonus flags, each with a shot
// target. The first flag sunk ends the hole and counts. A bonus flag sunk at or under its target
// pays its prize: an extra power-up pick after the hole (game/rogue.ts). A hole-in-one on any
// flag pays one too. No browser in here.
import { CONFIG } from '../config';
import type { FlagTier, Hole, HoleFlag, Prize, XZ } from './types';

const M = CONFIG.medium;
const NO_PRIZE: Prize = { kind: `none`, label: `Par` };
const ACE_PICK: Prize = { kind: `pick`, amount: 1, label: `Extra pick (ace)` };

/** A hole's flags, Home first: its own list, or for a hole without one the pin as Home. */
export function flagsOf(hole: Hole): HoleFlag[] {
  return hole.flags?.length ? hole.flags : [{ id: `home`, tier: `home`, pin: hole.pin, target: hole.par, prize: NO_PRIZE }];
}

/** The cups the ball can drop into on a hole, as BallSim takes them: the pin, then each bonus
 * flag's (so a cup's index is its flag's index in flagsOf). */
export function moreCups(hole: Hole): XZ[] {
  return flagsOf(hole)
    .slice(1)
    .map(f => f.pin);
}

/** A tier's name and colours (config medium.tiers). */
export function tierStyle(tier: FlagTier): { name: string; cloth: string; ink: string } {
  return M.tiers[tier];
}

/** The hole's end at one flag: the strokes, the target, the prize won (or none). */
export interface FlagResult {
  /** The hole's number. */
  hole: number;
  flagId: string;
  tier: FlagTier;
  strokes: number;
  target: number;
  /** Sunk at or under its target (not picked up). */
  won: boolean;
  /** The prize won (an extra pick), else null. */
  prize: Prize | null;
  /** Extra power-up picks won. */
  picks: number;
  ace: boolean;
  pickedUp: boolean;
}

/** The round's flags so far: each hole's result and the prizes won. */
export interface MediumState {
  prizes: { hole: number; flagId: string; tier: FlagTier; label: string }[];
  results: (FlagResult | null)[];
}

export function createMedium(holes: number): MediumState {
  return { prizes: [], results: Array.from({ length: holes }, () => null) };
}

/** The hole ended at `flag` in `strokes` (penalties counted). Picked up: nothing is won. */
export function flagResult(hole: Hole, flag: HoleFlag, strokes: number, pickedUp = false): FlagResult {
  const won = !pickedUp && strokes <= flag.target,
    ace = !pickedUp && strokes === 1,
    paid = won && flag.prize.kind === `pick` ? flag.prize : ace ? ACE_PICK : null,
    picks = paid ? (paid.amount ?? 1) + (ace && paid !== ACE_PICK ? 1 : 0) : 0;
  return { hole: hole.number, flagId: flag.id, tier: flag.tier, strokes, target: flag.target, won, prize: paid, picks, ace, pickedUp };
}

/** The round after a hole's result: the result and its prize recorded. */
export function applyResult(st: MediumState, r: FlagResult, index: number): MediumState {
  const results = [...st.results];
  results[index] = r;
  return {
    prizes: r.prize ? [...st.prizes, { hole: r.hole, flagId: r.flagId, tier: r.tier, label: r.prize.label }] : st.prizes,
    results,
  };
}

/** The strokes at which the ball is picked up: the Home target + medium.pickUpOver. */
export function pickUpAt(hole: Hole): number {
  return flagsOf(hole)[0].target + M.pickUpOver;
}

/** A flag's state from the lie (the live tracker): shots left to win it (the next stroke
 * counted), or 0: out (it can still end the hole, for no prize). */
export function shotsLeft(flag: HoleFlag, strokesTaken: number): number {
  return Math.max(0, flag.target - strokesTaken);
}

/** The words for a result (the toast and the card): "Blue flag in 2 (target 2): Extra pick". */
export function resultText(r: FlagResult): string {
  const name = M.tiers[r.tier].name,
    head = r.pickedUp ? `Picked up at ${r.strokes}` : `${name} flag in ${r.strokes} (target ${r.target})`;
  return r.prize ? `${head}: ${r.prize.label}` : r.tier === `home` && !r.pickedUp ? head : `${head}: no prize`;
}
