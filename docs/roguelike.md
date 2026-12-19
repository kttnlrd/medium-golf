# Medium Golf's roguelike run

Rules in `src/game/rogue.ts` (pure, tested in `tests/unit/rogue.test.ts`); numbers in
`medium.rogue` in `data/config.json`; the session's hooks are the `rogue*` methods in
`src/game/session.ts`; the screen is `src/view/rogue.ts`.

- **Endless, at par or you lose.** The three island holes are played round and round. After
  each hole the run's strokes are compared with its par: over par, the run is over. Strokes
  under par carry forward as a cushion.
- **Laps.** Each time round, every hole has `roughPerLap` (3) metres less rough inside its
  shore, down to `minRough` (4).
- **Targets.** Three bullseyes a hole, placed from the hole's seed on dry rough or fairway.
  A ball that flies or rolls through one takes a stroke off that hole (once each). A hole's
  score never goes under 1.
- **Wear.** Every swing but a putt costs the club `wear.swing` (7) of its 100, a mishit
  `wear.mishit` (6) more, a bunker shot `wear.bunker` (3) more. A worn club sprays up to
  `sprayDeg` (14) degrees either side at the end of its life (the square of the wear). At 0 it
  breaks and leaves the bag. Nothing repairs a club. The putter does not wear.
- **Power-ups.** After a hole at par or better, pick one of three (or none: Next hole):
  Head Start (one stroke off the next hole), Double Power, New Club (a broken club back, else
  the most worn made new; the only one that acts at once), Magnet Hole (wider cups), Dead Calm
  (no wind), Fresh Grips (no wear, no spray, no sidespin), Bullseye (targets take two off),
  Mulligan (the first water ball costs no penalty). Each lasts the next hole only.

Not yet: the run is not saved (a resumed round starts a new run); the flags' grit, coins and
draft prizes from the earlier fun test still show beside it and do nothing in the run.
