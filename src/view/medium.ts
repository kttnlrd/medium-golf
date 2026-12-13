// Medium Golf's HUD bindings (M0): the caddie card and the shape button read from the session
// each step (written to the page only when changed), the prize toast from its flag events and
// the scorecard's flag lines when the card shows. Nothing shows outside a Medium Golf round.
import { isMedium } from '../game/difficulty';
import type { Session } from '../game/session';
import { currentHintLabels } from '../input/hub';
import { createMediumHud, type FlagRow } from '../ui/medium';

const SHOWN = new Set([`flyover`, `address`, `swing`, `downswing`, `flight`, `rolling`, `settle`, `walk`, `holed`]);

export function bindMediumHud(session: Session): { update(): void } {
  const ui = createMediumHud({ target: i => session.cycleTarget(0, i), shape: () => session.cycleShape() });
  const on = () => isMedium(session.rules.difficulty) && !!session.medium;
  session.on(e => {
    if (e.type === `flag` && on()) ui.toast(e.result, e.text);
  });
  session.flow.on(to => {
    if ((to === `card` || to === `finished`) && on()) ui.card(session.medium, session.holeIndex === session.holes.length - 1);
    else if (to === `title` || to === `loading`) ui.card(null, false);
  });
  return {
    update() {
      const shown = on() && SHOWN.has(session.state) && !!session.ball;
      ui.show(shown);
      if (!shown) return;
      const s = session,
        taken = s.stroke - 1,
        dists = s.flagDistances();
      const rows: FlagRow[] = s.flags.map((flag, i) => {
        const next = taken + 1,
          over = next - flag.target;
        return {
          flag,
          dist: dists[i].dist,
          plays: dists[i].plays,
          left: Math.max(0, flag.target - taken),
          grit: over > 0 ? -over : next === 1 ? 2 : over < 0 ? 1 : 0,
        };
      });
      ui.setFlags(rows, s.targetIndex, s.medium!);
      const L = currentHintLabels();
      ui.setShape(s.shape, !s.putting && !!s.clubs[s.clubIndex]?.shapes && s.state === `address`, L.shape, L.target);
    },
  };
}
