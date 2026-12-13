// Medium Golf's multi-flag hole (design/medium-golf-design.md 2.1, 2.2): every hole has
// several flags, each with a shot target and a prize; the first flag sunk ends the hole and
// counts. At or under its target you win its prize; grit (the stroke bank) pays for the
// strokes over. M0 keeps it simple: grit, coins and the prizes won are counted over the round,
// with no run around it. No browser in here.
import { CONFIG } from '../config';
import type { FlagTier, Hole, HoleFlag, Prize, XZ } from './types';

const M = CONFIG.medium;

/** A hole's flags, Home first: its own list, or for a hole without one the pin as Home. */
export function flagsOf(hole: Hole): HoleFlag[] {
  return hole.flags?.length ? hole.flags : [{ id: `home`, tier: `home`, pin: hole.pin, target: hole.par, prize: { kind: `coins`, amount: M.homeCoins.base, label: `${M.homeCoins.base} coins` } }];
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

/** The hole's end at one flag: the strokes, the target, the prize won (or none) and grit. */
export interface FlagResult {
  /** The hole's number. */
  hole: number;
  flagId: string;
  tier: FlagTier;
  strokes: number;
  target: number;
  /** Sunk at or under its target (not picked up). */
  won: boolean;
  /** The prize won (a hole-in-one's upgraded), else null. */
  prize: Prize | null;
  /** Grit gained (under: +1, a hole-in-one +2) or lost (1 a stroke over the target). */
  gritDelta: number;
  /** Coins paid: a coin prize (the Home flag's 3, +2 a stroke under). */
  coins: number;
  ace: boolean;
  pickedUp: boolean;
}

/** The round's flags so far (design 2.2): grit (start 8, max 12, out at 0), coins, the prizes
 * won, each hole's result. */
export interface MediumState {
  grit: number;
  coins: number;
  prizes: { hole: number; flagId: string; tier: FlagTier; label: string }[];
  results: (FlagResult | null)[];
  /** Grit ran out (M0: said on the card; the round goes on). */
  gritOut: boolean;
}

export function createMedium(holes: number): MediumState {
  return { grit: M.grit.start, coins: 0, prizes: [], results: Array.from({ length: holes }, () => null), gritOut: false };
}

/** The hole ended at `flag` in `strokes` (penalties counted). Picked up: the hole scores the
 * Home target + medium.pickUpOver and nothing is won. */
export function flagResult(hole: Hole, flag: HoleFlag, strokes: number, pickedUp = false): FlagResult {
  const won = !pickedUp && strokes <= flag.target,
    ace = !pickedUp && strokes === 1,
    over = strokes - flag.target,
    gritDelta = over > 0 ? -over : over < 0 || ace ? (ace ? M.grit.ace : M.grit.under) : 0;
  let prize: Prize | null = null,
    coins = 0;
  if (won) {
    prize = flag.prize;
    // the Home flag pays its coins, +2 a stroke under (design 6.1)
    if (flag.tier === `home` && prize.kind === `coins`) {
      const amount = (prize.amount ?? M.homeCoins.base) + M.homeCoins.perUnder * Math.max(0, -over);
      prize = { ...prize, amount, label: `${amount} coins` };
    }
    if (ace) prize = upgraded(prize);
    if (prize.kind === `coins`) coins = prize.amount ?? 0;
  }
  return { hole: hole.number, flagId: flag.id, tier: flag.tier, strokes, target: flag.target, won, prize, gritDelta, coins, ace, pickedUp };
}

const DRAFT_UP: Record<string, string> = { Common: `Uncommon`, Uncommon: `Rare`, Rare: `Rare+` };

/** A hole-in-one's prize, one tier up (design 2.1; M0: a draft's rarity word goes up, coins and
 * grit +1). */
function upgraded(p: Prize): Prize {
  if (p.kind === `draft`) return { ...p, label: `${p.label.replace(/^(Common|Uncommon|Rare)\b/, m => DRAFT_UP[m] ?? m)} (ace)` };
  const amount = (p.amount ?? 1) + 1;
  return { ...p, amount, label: p.kind === `coins` ? `${amount} coins (ace)` : `+${amount} grit (ace)` };
}

/** The round after a hole's result: grit (a grit prize too) kept between 0 and max, coins, the
 * prize recorded. */
export function applyResult(st: MediumState, r: FlagResult, index: number): MediumState {
  const gritPrize = r.prize?.kind === `grit` ? (r.prize.amount ?? 1) : 0,
    grit = Math.max(0, Math.min(M.grit.max, st.grit + r.gritDelta + gritPrize)),
    results = [...st.results];
  results[index] = r;
  return {
    grit,
    coins: st.coins + r.coins,
    prizes: r.prize ? [...st.prizes, { hole: r.hole, flagId: r.flagId, tier: r.tier, label: r.prize.label }] : st.prizes,
    results,
    gritOut: st.gritOut || grit <= 0,
  };
}

/** The strokes at which the ball is picked up (design 2.1): the Home target + medium.pickUpOver. */
export function pickUpAt(hole: Hole): number {
  return flagsOf(hole)[0].target + M.pickUpOver;
}

/** A flag's state from the lie (the live tracker, design 2.3): shots left to win it (the next
 * stroke counted), or 0: out (it can still end the hole, for no prize). */
export function shotsLeft(flag: HoleFlag, strokesTaken: number): number {
  return Math.max(0, flag.target - strokesTaken);
}

/** The words for a result (the toast and the card): "Blue flag in 2 (target 2): Common draft". */
export function resultText(r: FlagResult): string {
  const name = M.tiers[r.tier].name,
    head = r.pickedUp ? `Picked up at ${r.strokes}` : `${name} flag in ${r.strokes} (target ${r.target})`;
  return r.prize ? `${head}: ${r.prize.label}` : `${head}: no prize`;
}
