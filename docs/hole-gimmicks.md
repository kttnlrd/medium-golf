# Medium Golf hole gimmicks

Every hole has one gimmick: the thing you remember it by. The list Harrison approved on 20 Dec
2026, with how each is built. "Built" holes are in `data/holes/medium/`.

The ground is one height for each point (`course.heightAt`): no overhangs, tunnels or loops.
Gimmicks made of shape (mounds, hollows, ridges) are cheap; ones that need something to float
or move need new engine work.

## Shape: no straight holes

No hole plays as a straight line (Harrison, 20 Dec 2026). Each bends, and the island bends with
its fairway:

| Hole | Bend |
|---|---|
| 1 Tiered Cake | the terraces curl left round the hill |
| 2 Stepping Stones | zig right to the middle stone, zag left to the green |
| 3 Halfpipe | an S: the trough (a curved `ridges` trough) swings right, left, right |
| 4 Lagoon | curls left round the lagoon's rim |
| 5 Ski Jump | dogleg right onto the ramp, then the jump |
| 6 The Spire | climbs round the mountain from the left |
| 7 Volcano | curls right to the cone |
| 8 Punchbowl | hooks left off the high tee into the bowl |
| 9 Knife Edge | the spine (a curved `ridges` ridge) snakes left, right, left |

## Harrison's

| Gimmick | How | Status |
|---|---|---|
| Staircase | terraces (flat-topped mounds) rising to the green | built: 1 Tiered Cake |
| Small islands you chip onto carefully | `island.lagoons`: sea cut through the island between pads | built: 2 Stepping Stones |
| Big curved bowl course | a wide hollow the hole plays round | built: 8 Punchbowl |
| Green is a floating island | needs a separate floating piece with its own collision | later (engine work) |
| Green is a steep mountain | a steep cone, the green on the peak: short rolls back down | built: 6 The Spire |

## Approved from the suggestions (all good)

| # | Gimmick | How | Status |
|---|---|---|---|
| 1 | Volcano: the cup in the crater, miss the rim and roll away | a cone with a hollow on top, the green in it | built: 7 Volcano (ice green) |
| 2 | Funnel green: land on the rim and it feeds in | a hollow round the green | built: 8 Punchbowl |
| 3 | Ski jump: chip onto a ramp that launches over water | a ramp mound before a lagoon gap | built: 5 Ski Jump |
| 4 | Halfpipe fairway: shots ride the walls and swing back | a long hollow with steep walls along the fairway | built: 3 Halfpipe |
| 5 | Spiral mountain: a road round a cone, or a risky short cut up it | ledges stepping round a cone | later |
| 6 | Ring lagoon: the green on an island in a lagoon | `island.lagoons` round the green | built: 4 Lagoon |
| 7 | Rice paddies: a staircase with a pond on each step | needs ponds above sea level | later (engine work) |
| 8 | Knife-edge ridge: a 3 m spine, drops to the sea either side | a long thin ridge, little rough | built: 9 Knife Edge |
| 9 | Ice green: almost no friction | `greenModifier: "ice"` (from Arcade) | built: on 7 Volcano |
| 10 | Conveyor strips: ground that pushes the ball | a new surface force | later |
| 11 | Sticky mud: the ball stops where it lands | a new surface | later |

## Also liked (pretty good)

| # | Gimmick | How | Status |
|---|---|---|---|
| 13 | Bumpers: pinball posts that bounce the ball hard | rocks with a bounce factor | later |
| 15 | Hopping cup: the cup moves to another green after each stroke | the flags' pads, the live cup changing | later |
| 16 | Fog hole: play from the minimap and the caddie's distances | per-hole fog | later |
| 17 | Plinko slope: a steep face covered in pegs | small rocks or posts on a slope | later |

Not taken up: 12 rising tide, 14 trampoline mushrooms (trampolines exist as Arcade entities and
may still appear on a hole).

The old hole 2, Switchback, had no gimmick of its own and is kept in
`data/holes/medium/retired/`.

## Idea

The run loops the holes; a later version could draw a different gimmick per hole each lap.
