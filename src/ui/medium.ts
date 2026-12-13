// Medium Golf's HUD (M0 fun test): the caddie card (every flag with its target, prize,
// distance, plays-as, shots left and the grit it would pay sunk with the next stroke; the
// flag aimed at highlighted, a row tapped aims there), grit and coins, the shot-shape button
// (full, punch, flop), the prize toast when a flag is sunk and the round's flags on the
// scorecard. Built in code (no markup in index.html) and shown only while a Medium Golf round
// is played. Styles in medium.css.
import './medium.css';
import { CONFIG } from '../config';
import type { FlagResult, MediumState } from '../game/medium';
import type { HoleFlag } from '../game/types';
import type { ShotShape } from '../game/clubs';

const M = CONFIG.medium;

export interface FlagRow {
  flag: HoleFlag;
  dist: number;
  plays: number;
  /** Shots left to win it (the next stroke counted), 0: out. */
  left: number;
  /** Grit if it is sunk with the next stroke. */
  grit: number;
}

export interface MediumHud {
  /** Shown while a Medium Golf round is played (hidden on the title, the replay...). */
  show(on: boolean): void;
  setFlags(rows: FlagRow[], target: number, state: MediumState): void;
  /** The shape button: the shape, whether the club has shapes, and the key's name. */
  setShape(shape: ShotShape, available: boolean, key: string, targetKey: string): void;
  toast(r: FlagResult, text: string): void;
  /** The scorecard's lines for the flags (null clears them). */
  card(state: MediumState | null, final: boolean): void;
}

const SHAPE_NAMES: Record<ShotShape, string> = { full: `Full`, punch: `Punch (low)`, flop: `Flop (high)` };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export function createMediumHud(act: { target(index: number): void; shape(): void }): MediumHud {
  const hud = document.getElementById(`hud`)!;
  // the caddie card
  const caddie = el(`div`, `paper hidden`);
  caddie.id = `caddie`;
  const head = el(`div`, `cd-head`),
    title = el(`span`, `cap`, `Flags`),
    grit = el(`span`, `cd-grit`),
    coins = el(`span`, `cd-coins`);
  grit.id = `cd-grit`;
  coins.id = `cd-coins`;
  head.append(title, grit, coins);
  const cols = el(`div`, `cd-cols unit`);
  cols.append(el(`span`, ``, `Flag · target · prize`), el(`span`, ``, `To pin`), el(`span`, ``, `Shots`), el(`span`, ``, `Grit*`));
  const list = el(`ol`, `cd-list`),
    keyLine = el(`div`, `cd-key unit kbd-only`);
  caddie.append(head, cols, list, keyLine);
  // the shape button (over the club card)
  const shapeBtn = el(`button`, `paper hidden`);
  shapeBtn.id = `shape-btn`;
  shapeBtn.setAttribute(`aria-label`, `Shot shape`);
  const shapeText = el(`span`, `sh-text`),
    shapeKey = el(`span`, `key kbd-only`);
  shapeBtn.append(el(`span`, `cap`, `Shot`), shapeText, shapeKey);
  shapeBtn.addEventListener(`pointerdown`, e => {
    e.preventDefault();
    e.stopPropagation();
    act.shape();
  });
  // the toast
  const toast = el(`div`, `hidden`);
  toast.id = `prize-toast`;
  toast.setAttribute(`role`, `status`);
  toast.setAttribute(`aria-live`, `polite`);
  hud.append(caddie, shapeBtn);
  document.body.append(toast);
  let toastTimer = 0,
    lastKey = ``,
    shown = false;
  const rows: HTMLLIElement[] = [];

  return {
    show(on) {
      shown = on;
      caddie.classList.toggle(`hidden`, !on);
      if (!on) shapeBtn.classList.add(`hidden`);
      document.body.classList.toggle(`medium-round`, on);
    },
    setFlags(data, target, state) {
      if (!shown) return;
      const key = JSON.stringify([data.map(r => [r.flag.id, Math.round(r.dist), Math.round(r.plays), r.left, r.grit]), target, state.grit, state.coins]);
      if (key === lastKey) return;
      lastKey = key;
      grit.textContent = `Grit ${state.grit}/${M.grit.max}`;
      grit.classList.toggle(`low`, state.grit <= 3);
      coins.textContent = `${state.coins} coins`;
      while (rows.length > data.length) rows.pop()!.remove();
      data.forEach((r, i) => {
        let li = rows[i];
        if (!li) {
          li = el(`li`);
          li.addEventListener(`pointerdown`, e => {
            e.preventDefault();
            e.stopPropagation();
            act.target(i);
          });
          rows.push(li);
          list.append(li);
        }
        const st = M.tiers[r.flag.tier as keyof typeof M.tiers];
        li.className = `${i === target ? `on` : ``} ${r.left ? `` : `out`}`;
        li.dataset.flag = r.flag.id;
        li.replaceChildren();
        const sw = el(`span`, `cd-cloth`, String(r.flag.target));
        sw.style.background = st.cloth;
        sw.style.color = st.ink;
        const name = el(`span`, `cd-name`);
        name.append(el(`b`, ``, st.name), el(`span`, `cd-prize`, r.flag.prize.label));
        const dist = el(`span`, `cd-dist`),
          m = el(`span`, `cd-m`);
        m.append(el(`b`, `num`, `${Math.round(r.dist)}`), el(`span`, `unit`, ` m`));
        dist.append(m);
        if (Math.abs(r.plays - r.dist) >= 2) dist.append(el(`span`, `cd-plays`, `plays ${Math.round(r.plays)}`));
        const left = el(`span`, `cd-left`, r.left ? `${r.left} to win` : `out`);
        const g = el(`span`, `cd-g ${r.grit > 0 ? `up` : r.grit < 0 ? `down` : ``}`, r.grit > 0 ? `+${r.grit}` : r.grit < 0 ? `${r.grit}` : `±0`);
        g.title = `Grit if sunk with this stroke`;
        li.append(sw, name, dist, left, g);
      });
    },
    setShape(shape, available, key, targetKey) {
      shapeBtn.classList.toggle(`hidden`, !shown || !available);
      shapeText.textContent = SHAPE_NAMES[shape];
      shapeKey.textContent = key;
      shapeBtn.dataset.shape = shape;
      keyLine.textContent = `*grit if holed this stroke · ${targetKey}: next flag, or tap one`;
    },
    toast(r, text) {
      const st = M.tiers[r.tier as keyof typeof M.tiers];
      toast.className = r.prize ? `win` : `miss`;
      toast.style.setProperty(`--tier`, st.cloth);
      toast.replaceChildren(
        el(`div`, `pt-head cap`, r.prize ? (r.ace ? `Hole in one!` : `Prize won`) : r.pickedUp ? `Picked up` : `No prize`),
        el(`div`, `pt-text`, text),
        el(`div`, `pt-grit unit`, `Grit ${r.gritDelta > 0 ? `+${r.gritDelta}` : r.gritDelta < 0 ? String(r.gritDelta) : `±0`}${r.coins ? ` · +${r.coins} coins` : ``}`),
      );
      clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.add(`hidden`), M.toastSeconds * 1000);
    },
    card(state, final) {
      // the card takes over from the toast
      toast.classList.add(`hidden`);
      const sheet = document.querySelector(`#scorecard .sheet`)!;
      let box = document.getElementById(`sc-medium`);
      if (!state) {
        box?.remove();
        return;
      }
      if (!box) {
        box = el(`div`);
        box.id = `sc-medium`;
        sheet.insertBefore(box, document.getElementById(`sc-total`));
      }
      box.replaceChildren();
      state.results.forEach((r, i) => {
        if (!r) return;
        const st = M.tiers[r.tier as keyof typeof M.tiers],
          line = el(`div`, `scm-line ${r.prize ? `win` : ``}`),
          sw = el(`span`, `cd-cloth`, String(r.target));
        sw.style.background = st.cloth;
        sw.style.color = st.ink;
        line.append(el(`span`, `scm-hole cap`, `Hole ${i + 1}`), sw, el(`span`, `scm-text`, `${st.name} in ${r.strokes}${r.prize ? `: ${r.prize.label}` : `: no prize`}`), el(`span`, `scm-grit`, `grit ${r.gritDelta > 0 ? `+` : ``}${r.gritDelta}`));
        box!.append(line);
      });
      box.append(
        el(`div`, `scm-total unit`, `${final ? `Round` : `So far`}: grit ${state.grit}/${M.grit.max} · ${state.coins} coins · ${state.prizes.length} ${state.prizes.length === 1 ? `prize` : `prizes`}${state.gritOut ? ` · out of grit` : ``}`),
      );
    },
  };
}
