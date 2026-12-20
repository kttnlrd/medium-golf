# Medium Golf's roguelike run

Rules in `src/game/rogue.ts` (pure, tested in `tests/unit/rogue.test.ts`); numbers in
`medium.rogue` in `data/config.json`; the session's hooks are the `rogue*` methods in
`src/game/session.ts` (tested through the session in `tests/unit/rogueSession.test.ts`); the
screen is `src/view/rogue.ts`. The bag is one wedge (full, punch, flop) and the putter.

- **Endless, at par or you lose.** The nine island holes, each built round one gimmick (`docs/hole-gimmicks.md`), are played round and round. After
  each hole the run's strokes are compared with its par: over par, the run is over. Strokes
  under par carry forward as a cushion.
- **Laps.** Each time round, every hole has `roughPerLap` (3) metres less rough inside its
  shore, down to `minRough` (4).
- **Targets.** Three bullseyes a hole, placed from the hole's seed on dry rough or fairway,
  each within `targets.reach` (58 m) of the tee or the fairway's line with no tree across the
  line. A ball that flies or rolls through one takes a stroke off that hole (once each); it
  pops with a ding. A hole's score never goes under 1.
- **Wear.** Every swing but a putt costs the wedge `wear.swing` (4) of its 100, a mishit
  `wear.mishit` (4) more, a bunker shot `wear.bunker` (2) more: some 25 clean swings. A worn
  club sprays up to `sprayDeg` (14) degrees either side at the end of its life (the square of
  the wear). At 0 it breaks (a crack on screen) and leaves the bag: the hole is putted from
  there. Nothing repairs a club. The putter does not wear. At `newClubAt` (30) or under, and
  with no wedge, New Club is always on the card.
- **Power-ups.** After a hole at par or better, pick one of three (or none: Next hole):
  Head Start (one stroke off the next hole), Double Power (ball speed ×`doublePower` 1.5: a
  full wedge carries about twice as far), New Club (a new wedge; the only one that acts at once), Magnet Hole (wider cups), Dead Calm
  (no wind), Fresh Grips (no wear, no spray, no sidespin), Bullseye (targets take two off),
  Mulligan (the first water ball costs no penalty). Each lasts the next hole only.

A bonus flag sunk within its target pays an extra pick on the card (two for an ace there); an ace
on Home pays one.

**Saved.** The run is saved with the round at each address (score, bag and wear, lap,
power-ups, targets hit): Continue round on the title takes it up where the ball lay. A lost run
clears the save, so a reload cannot undo it; a lap is not a finished round for the best-rounds
list.

**Balance.** `npm run rogue:report` plays seeded runs with the run bot (`tests/sim/rogueBot.ts`;
`ROGUE_SEEDS`, `ROGUE_HOLES`) and writes `production/qa/evidence/rogue-report.md`:
holes survived, each hole's par-or-better rate, the wedge's wear hole by hole.
`tests/unit/rogueBot.test.ts` keeps loose bounds on it in the unit suite.

Hole 1 is a par 3 at about 100 m (two wedges and a putt): the tightest par on the course, so a
run cannot bank strokes cheaply there. With it at par 4 the bot banked a cushion every lap and
94% of runs lasted 18 holes (19 Dec 2026).

With the nine bent gimmick holes (20 Dec 2026) the bot survives a median 4 holes and 25% of
runs reach 12 (it was 8 and 40% on the straight nine). Nothing gives an easy birdie to bank any
more (Halfpipe used to), and Knife Edge, the ninth, is the wall: under half par it, with a ball
in the sea most times.
