# Medium Golf: game design v1

> **Superseded in part (Dec 2026).** The built game dropped grit, coins and drafts. The bag is
> one wedge (full, punch, flop) and a putter; a bonus flag sunk within its target pays an extra
> power-up pick; the run is the endless three-hole roguelike in `docs/roguelike.md`, lost when
> the run goes over par. Sections below that describe grit and the long bag are the earlier plan.

Working title. A browser 3D golf roguelite, forked from the golf game's Arcade mode. Research
behind each decision: `design/roguelite-research.md`. Art: stylised low-poly, every model built
in Sculta.

## 1. Pitch and pillars

**Pitch.** Golf in a toybox. Holes are 40 to 180 m, stacked with hills, ledges, water and
mischief. Every hole has several flags, each with its own shot target and prize. Sink one in its
target or fewer and you take the prize. Take the safe flag on the open green, or go for the gold
flag on the island behind the barrels. Strokes are your health. Prizes are your build: stubby
clubs, strange balls and charms that change how the ball flies, bounces, skips and rolls. Climb
three acts on a branching map, beat a boss at the top of each, and do it again on a harder
handicap. A run takes about 25 minutes.

| Pillar | Meaning | Test |
|---|---|---|
| **Read it from the tee** | Every hole is a puzzle you can see whole: flags, targets, prizes, hazard timings, critter intent | A new player can say which flag they are going for, and why, before the first shot |
| **The build changes the shot** | Items add or change shot verbs (skip, bank, brake, steer, blast), not just numbers | Two runs with different builds play a hole by different routes |
| **Small, dense, steep** | Short holes, lots in them, big elevation. Every shot has a decision | No hole has a shot with nothing to think about |
| **One tension, every scale** | Strokes buy ambition: the flag you chase, the gnome you go for, the elite node you take | Each choice can be described as "spend strokes for X" |
| **Swing is the skill** | The existing hold-release-tap meter does everything. No dice, no cards | Better meter play always helps |
| **One more go** | 25-minute runs, a daily seed, unlocks that add variety, not power | Losing shows what was found and what is next |

## 2. The multi-flag hole (core mechanic; the user's idea)

> The user's idea: "multiple holes in a course and the hole has a number of shots, if you get
> there in those shots or less you get the buff." It is the centre of the game. It moves the
> roguelite route choice onto the course itself, so every hole is a small risk/reward decision.

### 2.1 Rules
| Rule | Decision |
|---|---|
| Flags per hole | **Normal holes: 3** (Home + 2 bonus). **Par 2 holes: 2** (Home + 1). **Elite holes: 3**, all bonus tier or better. **Boss holes: 1** plus the boss rule. **Secret flag:** about 30% of holes hide a 4th |
| Each flag has | A **target** (shots, shown on the flag) and a **prize** (an icon floating over the cup) |
| Which flag counts | **The first flag you sink ends the hole and counts.** There is no pre-pick: after a bad drive you can bail to Home. The mid-hole switch is part of the game |
| At or under target | You win that flag's prize |
| Over target | No prize. The hole still ends. Grit pays for the strokes over (2.2) |
| Pick-up | At Home target + 4 strokes the ball is picked up and the hole scores Home target + 4 |
| Penalty strokes | Count toward the target |
| Hole-in-one on any flag | Prize upgraded one tier, +2 grit |

### 2.2 Flags and the stroke bank (grit)
Grit is the run's health: start 8, max 12, run over at 0 (as in Arcade's bank).

- Sink a flag over its target: lose 1 grit per stroke over.
- Sink a flag under its target: +1 grit (once per hole; +2 for a hole-in-one).
- Sink a flag exactly on its target: grit unchanged, prize won.

The **Home flag** sits on the big main green. Its target is the hole's par and its prize is
modest. Bonus flags have tighter targets for their position and bigger prizes. Going for gold and
missing costs grit, and that is the risk.

### 2.3 Tiers and how they are shown
| Tier | Flag cloth | Bot success at target (2.6) | Typical prize |
|---|---|---|---|
| Home | White | ≥ 85% | Coins: 3, +2 per stroke under |
| Blue | Blue | about 50% | Common draft (1 of 3), 8 coins, repair all +25, a trick ball |
| Purple | Purple | about 30% | Uncommon/rare draft, club temper, +1 grit, cleanse a curse |
| Gold | Gold, sparkles | about 15–25% | Rare draft, +2 grit, a key (opens a locked map node), 20 coins |
| Secret | No flag until found, then green | Any | A rolled Purple or Gold prize |

- **On the flag:** the target is a big number on the cloth. The prize icon spins over the cup and
  can be read from the tee.
- **Tee flyover:** visits each flag in turn with a banner: "Gold flag: 2 shots, Rare charm".
- **Caddie card** (HUD, toggle): the list of flags with target, prize and distance.
- **Live tracker:** after each shot the HUD shows each flag's state from the current lie: "Blue:
  2 left", or greyed "Gold: out" once it can no longer be won.
- **Map node tooltip:** shows the hole's archetype and its best prize icon (2.5).
- **Secret flags:** a glint and a chirp within 12 m while roaming, or revealed by an item.

### 2.4 Prizes and the draft
There is **no automatic draft after a hole.** Drafts come from flags, elites, bosses and
treasure. A cautious player who always takes Home stays alive but builds slowly. **Pity:** after
3 holes in a row with no draft prize, the next hole's Home flag carries a Blue draft.

| Prize | Effect |
|---|---|
| Draft (common / uncommon / rare) | Pick 1 of 3 items from the pools (§5); tier sets the rarity odds |
| Coins | 5 / 8 / 12 / 20 |
| Grit | +1 / +2 (not above max) |
| Repair | Every club +25 durability |
| Trick ball | A random trick ball (if a slot is free) |
| Temper | One club gains its second mod socket, or a "+" version (§5.1) |
| Cleanse | Remove one curse |
| Key | Opens a locked node or shortcut on the act map |
| Coupon | -40% on one shop item this act |
| Pin sheet | Shows the flags and prizes of every hole on the act map |

### 2.5 With the run map, shops, curses and items
| System | Interaction |
|---|---|
| Run map | Each hole node shows its best prize icon. You route toward the prizes you need: a repair, a rare, a key. Locked nodes (a treasure, a short cut past an elite) need a key from a Gold flag |
| Elites | 3 flags, Blue or better, one guaranteed Rare draft. Tighter targets, more hazards |
| Bosses | One flag. Win at or under target: a boss charm (1 of 3). Over target: a lesser reward and grit loss |
| Shops | Sell flag items (below) and the Pin Sheet consumable |
| Curses | Some curses hit flags: Short Targets, Blank Flags, Taxed Prizes (§5.6) |
| Items | Extra Tee, Divining Rod, Gilded Pin, Encore, Flag Magnet, Scorecard Pencil (§5.4) |

### 2.6 How the generator places flags fairly
1. Each hole archetype (§3.4) defines **pin pockets**: places a green pad can go (the main green,
   a ledge, an island, behind a wall, down a pipe's exit). The Home flag always takes the main
   green.
2. Pockets are at least 15 m apart. A pad is at least 8 m across. A cup is at least 3 m from the
   pad's edge, and no hazard is within 2.5 m of a cup.
3. **The bot proves each flag.** The existing test golfer plays each flag N times with
   human-like spread (accuracy error set by the run's handicap). Generation uses N = 40 in a
   worker; the offline kit audit uses N = 200. The flag's target is the smallest T at which the
   bot's success meets the tier's threshold (2.3). The Home target is clamped to par.
4. **Tier comes from measured difficulty, not position.** A pocket that turns out easy gets a
   Blue prize, whatever the template hoped for.
5. **Distinct routes.** The hole is rejected if two flags' best first shots land in overlapping
   zones (more than 50% overlap): each flag must ask for a different plan.
6. **Reject rules:** any flag whose success is under 10% at T ≤ Home par + 1; any secret flag
   in plain sight from the tee; a tee shot that can reach a Gold cup with an easy roll-in.
7. The run's seed fixes everything, so the daily seed gives everyone the same flags.

## 3. Medium golf: the course

### 3.1 Scale
| | Arcade (now) | Medium Golf |
|---|---|---|
| Hole length (Home flag) | ~100–450 m | **40–180 m** |
| Par 2 | — | 40–75 m |
| Par 3 | 100–200 m | 70–130 m |
| Par 4 | 250–420 m | 120–180 m |
| Footprint | Long and thin | Fits 200 × 140 m. Holes fold, climb and stack |
| Tee-to-green elevation | Gentle | Up to ±35 m. Fairway slopes up to 20%. Ledges, tiers and drops |
| Hazards | A few per hole | **Budget: 1 per 15 m of Home length + 1 per bonus flag**. Dangerous ones (cars, carts, boulders) count 2 |
| Critters | Spawns plus a pace director | One critter type per normal hole, two on elites |

**"Plays as" is central.** The HUD already shows elevation-adjusted distance ("plays-as"). With
±35 m of elevation, a 120 m hole can play 85 m or 150 m. The aim preview shows plays-as to each
flag.

### 3.2 The club set
Shorter, stubbier clubs. Ball and golfer stay real size. **Club heads are physically smaller:**
shafts are about 80% of real length and heads about 75% of real size. They are chunky low-poly
silhouettes, each head shape different so it reads at a glance and mods show on the head (§5.1).
The ball's speeds per club are retuned in `config.json` `clubs` so carries match the table.

| Club | Carry (m) | Launch | Roll | Role |
|---|---|---|---|---|
| Stub Driver | 110 | Low-mid | Long | Par 4 tee shots, long carries |
| Spoon (wood) | 95 | Mid | Medium | Off the deck, uphill holes |
| 4 Iron | 80 | Mid | Medium | Long approach |
| 6 Iron | 65 | Mid-high | Medium | The workhorse |
| 8 Iron | 50 | High | Short | Approach to tiered greens |
| Pitch | 35 | High | Short, checks | Over walls, onto ledges |
| Lob | 20 | Very high | Dead | Straight up and over |
| Putter | Roll | — | — | Greens and bump-and-run from the fringe |

- **Bag:** 6 slots including the putter. Starting bag: Stub Driver, 6 Iron, Pitch, Putter (4).
  Draft and shop fill the other 2. Choosing what to carry is a build decision (Balatro slots).
- **Shot shapes on every club:** full; **punch** (hold down: launch -40%, carry -20%, under
  branches); **flop** (hold up: launch +50%, carry -25%, lands soft). That gives three heights
  per club with no new input.
- **Wear** is kept from Arcade (durability 100; clean swing 2, mishit 5, bunker 8, tree 6, enemy
  4, blast 10). It is a lighter resource because holes are short and the Clubhouse repairs.

### 3.3 Terrain kit
Tiers (terraces with stone or timber walls), ledges, ramps, bowls, ridges, cliffs, steps, dunes,
quarry benches, ponds with lily pads, streams, waterfalls. Surfaces: tee, fairway, rough, deep
rough, sand, green, rock (high bounce), timber (a hard bank), water. Walls and rocks are **bank
surfaces**: the aim preview can show the first rebound (§5.3, Bumper tag).

### 3.4 Hole archetypes (hand-made kits, procedural fill)
Each archetype is a hand-made kit: a shape, pin pockets, hazard slots with probabilities (the
Spelunky approach), and mirroring. The generator fills it from the seed, then the bot proves it
(2.6).

| # | Archetype | Par | Length | Shape | Flags | Memorable because |
|---|---|---|---|---|---|---|
| 1 | **Tiered Cake** | 3 | 80–110 | Three terraces rising to the green | Home on top tier; Blue on the middle tier past a sprinkler; Gold on a tiny top pad | Choosing which tier to land on; plays-as changes by tier |
| 2 | **Punchbowl** | 2 | 45–70 | The green sits in a bowl; everything funnels | Home in the bowl; Blue on the rim | Wild bounces that still come home; ace chances |
| 3 | **Island Hop** | 2–3 | 60–110 | Island green in a pond, lily pads as stepping stones | Home on the shore green; Gold on the island | Skip and Sticky builds shine; pure nerve |
| 4 | **Switchback** | 4 | 140–180 | Zig-zag down a hillside | Home at the bottom; Gold reached by a cliff short cut | Long elevation drops; the short cut plays half the length |
| 5 | **Chute** | 3 | 80–120 | A narrow canyon with rock walls | Home at the exit; Blue in a side alcove | Bank shots off the walls |
| 6 | **Volcano** | 3 | 70–100 | Green on a cone top; short shots roll back down | Home on the cone; Purple in the crater (a geyser launches the ball) | Exact distance or nothing |
| 7 | **Hog's Back** | 4 | 130–170 | Fairway on a narrow ridge, drops on both sides | Home at the end; Blue down the left slope | Roll and wind control |
| 8 | **Quarry Drop** | 3 | 110–150 | Tee 25–35 m above the green on a quarry bench | Home below; Gold on a bench halfway down | Playing 30% shorter; mine carts cross the floor |
| 9 | **Fortress** | 3 | 70–110 | Green 15–20 m up behind walls; a drawbridge opens on a timer | Home inside; Blue on the battlement | Flop shots and timing |
| 10 | **Crossing** | 4 | 120–170 | A road or rail crosses twice | Home past both; Purple on a ledge between | Timing traffic; riding a van roof |
| 11 | **Pipe Dream** | 3 | 70–120 | Drainage pipes link levels (in at one end, out the other) | Home direct; Gold only via a pipe | Discovering the secret route |
| 12 | **Split Fairway** | 4 | 130–180 | Two fairways: safe and long, or short over a barrel field | Home reachable either way; Gold at the end of the risky line | A clean route choice in one picture |
| 13 | **Sprinkler Garden** | 2 | 40–65 | A small green ringed by sprinklers on cycles | Home centre; Blue past the sweep | Timing the putt between jets |
| 14 | **Blind Dune** | 3 | 90–130 | Links: the green is hidden behind a dune, with a marker post | Home behind; Purple on the dune face | Trusting the marker; the wind |
| 15 | **Staircase** | 4 | 120–170 | Plateaus stepping down or up | Home at the end; Blue on plateau 2 | Each plateau is a safe landing; skipping one is risky |
| 16 | **Windmill Hill** | 3 | 70–100 | A big low-poly windmill on a hill; the blades block on a cycle | Home behind it; Gold through it | The one deliberate minigolf nod per act |

### 3.5 Act themes
| Act | Theme | Base style | Extra hazards | Critters | Boss options |
|---|---|---|---|---|---|
| 1 | **Parkland Mess** | meadow | Sprinklers, barrels, trampolines, ponds | Plover, gopher, squirrel | Groundskeeper; Goose King |
| 2 | **Clifftop Links** | links | Gusts, dunes, pot bunkers, waterfalls | Geese, crab, seagull | The Rival Pro; The Gale |
| 3 | **Badlands Quarry** | badlands | Mine carts, boulders, geysers, pipes, barrels | Gopher, mole, bats | Mole Queen; The Excavator |

## 4. Run structure

### 4.1 The act map (Slay the Spire style, short)
- **3 acts.** Each act map has 6 rows of nodes plus a boss row, 3–4 columns, paths that branch
  and merge, never backward. The whole act is visible, including the boss.
- You visit **6 nodes + the boss** per act: about 4 holes per act, **about 15 holes a run**.
- At **~90 s a hole** plus shops and the map, a run is **about 25 minutes**.

| Node | Icon | What happens |
|---|---|---|
| Hole | Flag | A normal multi-flag hole. The icon shows its archetype and best prize |
| Elite hole | Red flag with horns | Elite modifiers (4.3), 3 bonus-tier flags, a guaranteed rare |
| Shop | Pro shop hut | §6.2 |
| Clubhouse | Clubhouse | Choose one: repair all clubs +50; +3 grit; or temper a club |
| Event | ? signpost | §4.4 |
| Lost & Found | Bin | A free draft (uncommon odds) and coins |
| Boss | Boss portrait | Boss hole |
| Locked | Padlock | Needs a key (Gold flag prize). Usually a Lost & Found or a short cut |

**Placement rules.** Row 1 is always holes. No elites in rows 1–2. Row 5 always offers a
clubhouse on at least one path. Every act has a shop reachable on every path by row 4. Elite,
shop and clubhouse are never on consecutive nodes. Events use an anti-streak table: each node
since the last event raises the chance of the next "?" being an event.

### 4.2 Holes in an act
Archetypes are drawn from the act's list with no repeat in an act. Par mix per act: about one
par 2, two par 3, one par 4 (the boss hole is par 3 or 4).

### 4.3 Elites
An elite hole is a normal archetype plus one modifier, shown on the map:

| Modifier | Effect |
|---|---|
| Rush hour | Traffic or carts ×2 |
| Powder day | Every hazard slot that can be a barrel is a barrel |
| Night | Lit by lamps; the aim line is 60% long; flags glow |
| Gale | Wind ×1.8; gusts every 8 s |
| Moving greens | Every green gets a silly-green modifier |
| Nest | Two critter types, both aggressive from the start |

### 4.4 Events (examples, 15 at launch)
| Event | Choice |
|---|---|
| The Hustler | Bet 10 coins: hit a 40 m target in one shot to double it |
| Rusty bag | Take a random rare club, gain a curse |
| The Caddie | Pay 15 coins: he carries 1 extra trick ball for the act |
| Wishing well | Throw in a trick ball: 50% a rare charm, 50% nothing |
| Long drive contest | One drive; every 10 m past 90 is 2 coins |
| Sacrifice | Snap a club: gain a rare charm of its tag |
| Lost ball hunt | A tiny roam area: find 3 balls in 30 s |
| The Groundsman's shed | Repair one club fully, or take Duct Tape |
| Haunted green | Play one putt: hole it for a boss charm; miss for a curse |
| Fortune teller | See the next boss's rule and swap it for the other act boss |

### 4.5 Bosses
Each boss is a hole with one flag and a rule shown on the map from the start of the act, so you
can build to counter it (Balatro boss blinds). The boss changes the hole in two phases
(Inscryption).

| Boss | Act | Rule | Counters |
|---|---|---|---|
| **The Groundskeeper** | 1 | Mows lanes along a telegraphed route; cut rough plays as fairway; the mower runs you over | Roll builds use his lanes; critter builds stall him |
| **Goose King** | 1 | Sits on the green. Each time you land on the green he moves the pin to a new pocket. Hit him with the ball 3 times to pin him down | Bumper and Boom builds |
| **The Rival Pro** | 2 | A ghost golfer plays the hole beside you. You must hole out in fewer strokes than him. His shots are shown before yours | Pure golf: the skill check |
| **The Gale** | 2 | A wind spirit turns the wind every shot, telegraphed by a weather vane. Phase 2: gusts tear flags across the green | Heavy ball, Air builds that ride it |
| **Mole Queen** | 3 | The green is riddled with holes. She pops up and swaps the cup to another hole every 10 s. Bonk her to stop it | Critter builds; Sticky ball |
| **The Excavator** | 3 | A digger reshapes the terrain between shots (raises ridges, digs trenches), telegraphed by survey stakes | Air and Lob builds |

Boss reward: at or under target, a **boss charm** (pick 1 of 3; strong with a downside, §5.5)
and 20 coins. Over target: 10 coins, no charm. The run ends on a grit of 0, as anywhere else.

## 5. The build

Four kinds of item. Slots keep each run focused: **clubs 6** (bag), **charms 5**, **trick balls
3**, **core ball 1**. Curses take no slot but sit on the scorecard.

### 5.0 Synergy tags
Every item has 1–2 tags. Tags are the legibility layer (Hades gods, Balatro joker families). The
HUD shows the tags you own with a count. At **3 of a tag** the tag's **set bonus** switches on.
**Duo charms** only appear in drafts once you own at least 2 items of each of their two tags.

| Tag | Colour | Theme | Set bonus at 3 |
|---|---|---|---|
| BUMPER | Orange | Rebounds off walls, rocks, carts, critters | Aim preview shows the first two rebounds |
| SKIP | Teal | Water skipping and lily pads | Water never costs a penalty if the ball skips at least once |
| AIR | Sky blue | Height, hang time, in-flight control | Wind on the ball's descent -30% |
| ROLL | Green | Ground game, slopes, rough | Rough no longer slows a rolling ball |
| SPIN | Purple | Backspin, curve, after-landing control | +1 use of every after-landing nudge |
| BOOM | Red | Barrels and blasts | Blasts never push your ball backward |
| CRITTER | Brown | Enemies and animals | Critters show their intent 2 s earlier and pay +2 coins |
| GREED | Gold | Coins and the economy | Interest cap +2 |
| GRIT | Grey | The stroke bank, flags, safety | Pick-up limit +1 and the first over-target stroke each act is free |

**Trigger engine.** Items are data. Each declares triggers on ball and game events: `launch`,
`apex`, `rebound(surface)`, `skip`, `land`, `stop`, `enterHazard(kind)`, `blast`,
`critterHit`, `holeOut(flagTier, strokesVsTarget)`, `holeStart`, `shopEnter`. Effects are a small
set: coins, style, grit, change a ball parameter for the rest of this shot, grant a tap verb,
spawn a blast. The Arcade `applyModifiers` stack is kept for stats.

**Style.** Trick events score Style: a rebound 5, a skip 5, each second of air past 3 s is 5, a
critter hit 10, a hole-out from off the green 20, a Gold flag 30. Charms add or multiply Style.
At the end of each hole Style converts to coins at 10 : 1. Style is also part of the final score.
It never decides survival; only grit does.

### 5.1 Clubs (bag items) — verbs on a club
Each club has **1 mod socket** (rare clubs 2). A Temper prize adds a socket or makes a "+"
version (+10% carry, -20% wear). Base clubs are in §3.2.

| # | Club | Tag | Rarity | Carry | What it does to the shot |
|---|---|---|---|---|---|
| 1 | **Skipper Iron** | SKIP | Common | 55 | Launch 8°. A ball landing on water skips up to 3 times (each skip keeps 70% speed) |
| 2 | **Bumper Iron** | BUMPER | Common | 60 | Rebounds off walls and rocks keep 85% speed (normally 55%); the preview shows the first rebound |
| 3 | **Sky Lob** | AIR | Uncommon | 25 | Launch 72°. Lands dead (no roll). Clears a 10 m wall from 6 m away |
| 4 | **Boomerang Wood** | SPIN | Uncommon | 90 | After the accuracy tap, hold left or right to curve up to 25 m |
| 5 | **Chipper** | ROLL | Common | 30 | Launch 18°, roll ×2.2, climbs slopes up to 25% |
| 6 | **Pogo Driver** | BUMPER, AIR | Uncommon | 95 | First bounce keeps 80% speed and goes high: carry obstacles on the bounce |
| 7 | **Rail Driver** | ROLL | Rare | 105 | No curve or wind drift, accuracy zone +35%, roll ×1.3. Cannot punch or flop |
| 8 | **Blaster Wedge** | BOOM | Uncommon | 35 | No bunker penalty or wear; a shot from sand makes a 3 m blast at the lie (clears critters, sets off barrels) |
| 9 | **Croquet Mallet** | ROLL | Uncommon | Roll 40 | A putter usable anywhere: a pure ground shot that hugs slopes |
| 10 | **Spade** | ROLL, GRIT | Rare | 50 | Shots from rough and deep rough play as fairway |
| 11 | **Rusty Niblick** | GRIT | Cursed | 20–80 | Any distance by power alone (no accuracy tap needed), but wears ×2 |

### 5.2 Core balls — one at a time, permanent until swapped
| # | Ball | Tag | Rarity | Effect |
|---|---|---|---|---|
| 1 | Standard | — | Start | As now |
| 2 | **Rubber** | BUMPER | Common | Restitution ×1.6, roll ×1.2 |
| 3 | **Lead** | ROLL | Common | Wind ×0.3, carry ×0.92, ploughs through rough, plugs in sand, never skips |
| 4 | **Feather** | AIR | Common | Carry ×1.1, wind ×2, floats on water and drifts to shore (no penalty) |
| 5 | **Flat Stone** | SKIP | Uncommon | Skips up to 4 times on any club; low bounce on land |
| 6 | **Magnet** | BUMPER | Uncommon | Pulled toward metal within 3 m: flagsticks, carts, pipes, barrels |
| 7 | **Lucky** | GREED | Uncommon | +1 coin per rebound and per skip (max 5 a shot) |
| 8 | **Ember** | BOOM | Rare | Once per hole, tap during flight or at rest: a 3 m blast at the ball |

### 5.3 Trick balls — consumables, 3 slots
The seven Arcade special balls carry over (sticky, bouncy, heavy, homing, boom, ghost, split),
plus:

| # | Ball | Tag | Effect |
|---|---|---|---|
| 8 | **Parachute** | AIR | Tap in flight: the ball drops gently straight down from where it is |
| 9 | **Rocket** | AIR | Tap in flight: +20 m along the current heading |
| 10 | **Mulligan** | GRIT | Replay the last shot from where it was, no stroke counted |

Two trick balls of the same tag can be **fused** at the shop (5 coins) into a third of that tag
(Ball x Pit).

### 5.4 Charms (relics) — 5 slots
| # | Charm | Tag | Rarity | Effect |
|---|---|---|---|---|
| 1 | **Pinball Wizard** | BUMPER | Common | Each rebound in a shot adds +8% speed (max 3) |
| 2 | **Bank Teller** | BUMPER, GREED | Common | +2 coins per rebound off a wall or rock |
| 3 | **Stone Skipper's Medal** | SKIP | Common | +1 skip on every ball; each skip gains 4 m |
| 4 | **Frog Prince** | SKIP, CRITTER | Uncommon | Lily pads act as small greens: a ball stopping on one plays from a fairway lie |
| 5 | **Kite String** | AIR | Uncommon | Once per shot, hold the swing button in flight: the ball holds its height for 1 s |
| 6 | **Hang Time** | AIR, GREED | Common | +1 coin per full second of flight over 3 s |
| 7 | **Groundhog** | ROLL | Common | Ball loses no speed in rough |
| 8 | **Bowling Shoes** | ROLL | Uncommon | A rolling ball crosses a bunker without stopping if it enters faster than 4 m/s |
| 9 | **Backspin Gloves** | SPIN | Common | After landing, hold back: the ball pulls back up to 6 m |
| 10 | **Side Hustle** | SPIN | Uncommon | After the first bounce, nudge left or right up to 4 m (once a shot) |
| 11 | **Powder Monkey** | BOOM | Common | Barrels you set off pay 3 coins; blasts never push your ball backward |
| 12 | **Chain Reaction** | BOOM | Uncommon | Barrel blasts reach 1.6× as far and chain instantly |
| 13 | **Bird Feeder** | CRITTER | Common | Plovers and seagulls peck your ball toward the nearest flag, not away |
| 14 | **Goose Whisperer** | CRITTER | Uncommon | Geese never attack; a goose hit by the ball pays 5 coins and 10 Style |
| 15 | **Gopher Union** | CRITTER, ROLL | Uncommon | Gophers carry your ball to the best lie in range, not the worst |
| 16 | **Piggy Bank** | GREED | Common | Interest +1 per 10 coins, cap +3 → +5 |
| 17 | **Golden Tee** | GREED | Uncommon | Coin prizes ×1.5 |
| 18 | **Spare Ball Bag** | GRIT | Common | The first penalty stroke each hole is free |
| 19 | **Second Wind** | GRIT | Rare | Once per act, when grit would hit 0, it becomes 2 |
| 20 | **Caddie Book** | GRIT | Common | Gust timings, sprinkler cycles and critter routes are shown on the tee flyover |
| 21 | **Extra Tee** | GRIT | Uncommon | Once per hole, at the tee, give one flag +1 target |
| 22 | **Divining Rod** | GRIT | Uncommon | Secret flags are shown from the tee; secret flag chance 30% → 60% |
| 23 | **Gilded Pin** | GREED | Rare | Once per hole, raise one flag's prize by one tier (target unchanged) |
| 24 | **Encore** | GRIT | Rare | Sink a bonus flag under target: play on to the Home flag from the fringe; its prize is added if you make Home's target counting all strokes |
| 25 | **Flag Magnet** | GRIT, BUMPER | Uncommon | Purple and Gold cups pull the ball in within 0.6 m |
| 26 | **Duct Tape** | GRIT | Common | The first club to break each act survives with 20 durability |
| 27 | **Whetstone** | GRIT | Common | Repairs restore 50% more; wear -15% (hyperbolic with other wear items) |
| 28 | **Hot Hands** | SPIN | Uncommon | Three perfect accuracy taps in a row: the next shot +15% carry and zero curve |

**Duo charms** (drafted only with 2 + 2 of the tags):

| # | Duo | Tags | Effect |
|---|---|---|---|
| 29 | **Ricochet Rapids** | BUMPER + SKIP | Skips count as rebounds and rebounds as skips for all triggers |
| 30 | **Firework** | AIR + BOOM | Tap in flight: the ball bursts upward +8 m with a 4 m blast below it |
| 31 | **Lawn Bowler** | ROLL + SPIN | Putter and Croquet Mallet shots can be curved up to 30° along the path |
| 32 | **Pied Piper** | CRITTER + GREED | Each critter beaten this hole adds +1 to the hole's coin multiplier |
| 33 | **Trampolinist** | BUMPER + AIR | Trampolines launch 50% higher; tap during the bounce to choose its direction |

### 5.5 Boss charms (after a boss, pick 1 of 3; strong with a cost)
| # | Charm | Effect |
|---|---|---|
| 34 | **Glass Driver** | +25% carry on every club, wear ×3 |
| 35 | **Lucky Charm** | +1 grit on every flag made under target (cap lifted), hazard strength ×2 |
| 36 | **Greedy Gloves** | Double coins, wear ×1.5 |
| 37 | **Rocket Shaft** | +20% carry, accuracy zone -30% |
| 38 | **Bigger Bag** | +1 bag slot and +1 charm slot; max grit -3 |
| 39 | **Caddie Contract** | Drafts offer 4; shops have one fewer stall |

### 5.6 Curses
Gained from events, rusty items and some boss phases. Removed at the Clubhouse (instead of its
other choices), at the shop (15 coins) or by a Cleanse prize. Some convert: after a stated
condition the curse becomes a matching charm.

| # | Curse | Effect | Converts? |
|---|---|---|---|
| 40 | **Yips** | Putter accuracy zone -40% | After 5 putts holed from over 3 m: becomes Hot Hands |
| 41 | **Butterfingers** | First shot each hole: 10% chance of a 10 m fumble | — |
| 42 | **Goose Magnet** | +1 gaggle on every hole | After 6 geese beaten: becomes Goose Whisperer |
| 43 | **Fog** | Aim line 50% long | — |
| 44 | **Heavy Bag** | Shop prices +25% | — |
| 45 | **Short Targets** | Bonus flag targets -1 | After 3 Gold flags taken anyway: becomes Gilded Pin |
| 46 | **Blank Flags** | Prize icons hidden until you are within 30 m | — |
| 47 | **Taxman** | Lose 20% of coins on entering a shop | — |

Count: 11 club variants, 7 new core balls, 3 new trick balls, 28 charms, 5 duo charms, 6 boss
charms and 8 curses (68 new items), plus the 7 carried-over trick balls: 75 in total.

### 5.7 Rarity, pools and anti-dominance
- **Odds in a draft:** Common 60 / Uncommon 30 / Rare 10. Purple prizes use 30 / 50 / 20 and Gold
  prizes 0 / 50 / 50. Rare odds +3% per act.
- **Pity:** a draft with no uncommon-or-better after 3 drafts guarantees one.
- **Pools:** each golfer (§7.2) adds 6 items to the pool that others do not see (Cobalt Core
  crew). Unlocks add items over time (§7.1).
- **No duplicates** of charms. Clubs can repeat.
- **Keeping strategies honest:**
  - Each archetype rewards different verbs (water, walls, height, roll), and the map shows which
    holes are ahead.
  - Boss rules counter specific builds, shown in advance.
  - Stats that tend toward a cap (accuracy, wind, wear) stack hyperbolically: `1 - Π(1 - x_i)`.
  - Under-target grit refunds are capped at +1 a hole (Lucky Charm is the stated exception, with
    hazards ×2).
  - Shop and reroll prices rise.
  - **Balance by bot:** the hook's test golfer plays seeded runs with fixed build policies ("all
    BUMPER", "always Home") overnight; win rate and pick rate per item are logged locally (Slay
    the Spire's metrics approach without a server).

## 6. Economy

### 6.1 Coins
| Source | Coins |
|---|---|
| Home flag | 3, +2 per stroke under target |
| Coin prizes | 5 / 8 / 12 / 20 |
| Style | 1 per 10 Style |
| Critters beaten | 2–5 by kind |
| Pickups while roaming | 1–5 (0–3 pickups a hole) |
| Gnomes (6.3) | — (they pay grit) |
| Interest at shop entry | +1 per 10 held, cap +3 |

Target: about 60–80 coins an act for a decent player.

### 6.2 Shop (one guaranteed per act, plus map shops)
| Stall | Count | Price |
|---|---|---|
| Clubs or core balls | 2 | 8 / 12 / 18 by rarity |
| Charms | 3 | 6 / 10 / 16 |
| Trick ball | 1 | 4 |
| Pin Sheet | 1 | 6 |
| Service: repair all +40 | — | 5 |
| Service: +1 grit | — | 8, then +4 each time this run |
| Service: remove a curse | — | 15 |
| Service: fuse trick balls | — | 5 |
| Reroll stalls | — | 3, +1 each time this shop |

### 6.3 Gnomes: strokes back on the course
Each hole has 0–2 garden gnomes in risky spots (on a ledge, by the barrels, on an island). Hit
one with the ball: a silver gnome gives +1 grit and a gold gnome +2 (not above max). Gnomes are
on the caddie card and in the flyover. Together with bonus flags, they are the course's
risk/reward targets (Cursed to Golf's shot idols).

### 6.4 Risk and reward at every scale
| Scale | Choice |
|---|---|
| Shot | Safe line or bank shot; punch under or flop over; go for the gnome |
| Hole | Home flag or the bonus flag; bail mid-hole |
| Act | Elite or not; route via the shop or the clubhouse; spend a key |
| Run | Spend coins now or hold for interest; take the cursed item; which boss charm |

## 7. Meta-progression, difficulty and scoring

### 7.1 Unlocks (variety, not power)
- **Item unlocks by deed.** Each locked item has a visible deed in the collection book: "Skip a
  ball 5 times in one shot" unlocks Flat Stone; "Take 3 Gold flags in one run" unlocks Gilded
  Pin. Undiscovered items show as silhouettes (Balatro).
- **Golfers** unlock by finishing acts (7.2).
- **Archetypes:** 10 at the start; 6 unlock through deeds (for example, find a secret flag
  unlocks Pipe Dream).
- **No permanent stat boosts.** The one exception is **Easy Caddie**, an opt-in assist (Hades
  God Mode): +1 starting grit per failed run, up to +4. Runs played with it are marked on the
  leaderboard.

### 7.2 Golfers (starting kits)
| Golfer | Start | Trait | Unlock |
|---|---|---|---|
| **The Pro** | Standard bag, Standard ball | Accuracy zone +10% | Start |
| **The Skimmer** | Skipper Iron instead of the 6 Iron, Flat Stone ball | SKIP items 2× as likely in drafts | Finish act 1 |
| **The Groundskeeper's Kid** | Chipper, Croquet Mallet | Critters start passive | Finish act 2 |
| **The Demolitionist** | Blaster Wedge, Ember ball, 1 Boom trick ball | Blasts don't wear clubs | Win a run |

### 7.3 Difficulty ladder: Handicap
Golf's own word: a lower handicap is better. Each golfer has its own ladder. Winning at one level
unlocks the next, and every level keeps all the earlier ones (Slay the Spire Ascension, Balatro
stakes).

| Handicap | Adds |
|---|---|
| 18 | Base game |
| 16 | Elites get one extra hazard |
| 14 | Start with 7 grit |
| 12 | Shop prices +20% |
| 10 | Bonus flag targets: bot success thresholds -5% (tighter targets) |
| 8 | Wind +50% |
| 6 | Bosses get a third phase |
| 4 | Clubs start at 80 durability |
| 2 | Drafts offer 2 options |
| 0 (Scratch) | Boss flag targets -1; max grit 10 |

A Pact-style menu of toggles (Hades) is a later option once the ladder is tuned.

### 7.4 Daily seed
- The UTC day's seed (Arcade's `dailySeed`): fixed golfer (rotates daily), Handicap 18, same
  map, holes, flags and offers for everyone.
- **One scored attempt a day** (Spelunky). Retries are allowed but marked "practice".
- A share string: `MG-20261214-<score>-<flags taken>-<grit>`.

### 7.5 Scoring and the local leaderboard
**Final score = grit left × 100 + Style + coins + 50 per Gold flag + 25 per Purple + 200 per
boss beaten at or under target.** A failed run still scores for leaderboard and stats. Local
tables: best score per golfer × handicap, daily best per day, most flags in a run, lowest
strokes against targets. Stored in local save only.

## 8. Enemies and hazards for dense holes

### 8.1 Critters (one type per normal hole)
Every critter shows its **intent**: a marker where it is going and a ring that fills before it
acts (Into the Breach). Short holes mean the walks are short, so critters act mostly while the
ball is at rest and during the short roam. The combat swing is kept (hold, release, tap).

| Critter | Act | Behaviour | Intent shown | Beaten |
|---|---|---|---|---|
| Plover (kept) | 1 | Pecks a resting ball up to 3 m | Target spot marked | Any hit |
| Gopher (kept) | 1, 3 | Tunnels to a resting ball, carries it to the worst lie within 8 m | Dirt ripple path, target lie | One bonk |
| Squirrel (new) | 1 | Steals one trick ball from your slots if it reaches you | Chattering run line | One bonk; drops the ball and 3 coins |
| Geese (kept) | 2 | A gaggle chases and knocks the golfer back | Neck-out windup | 2 hits each |
| Crab (new) | 2 | Scuttles across sand; a ball in its path is carried sideways | Sideways track | One bonk |
| Seagull (new) | 2 | Takes a resting ball on the green to its nest (a fixed ledge) | Shadow circling | Hit the nest with a shot: ball back plus 5 coins |
| Mole (new) | 3 | Raises molehills on the fairway between shots (small bumps) | Ground bulge | One bonk |
| Bats (new) | 3 | Swirl in pipe mouths and tunnels; a ball through them is deflected 10° | Visible swarm | Boom blast |

### 8.2 Hazards
Kept from Arcade: barrel, trampoline, sprinkler, car road, gust zone, silly greens.
New (all entities in the existing registry):

| Hazard | Behaviour | Tag hooks |
|---|---|---|
| **Pipe** | Ball enters one end, exits the other at 70% speed | BUMPER, secret routes |
| **Bumper rock / hay bale** | High-restitution bank (0.85) | BUMPER |
| **Mine cart** | Like cars, on rails; the ball can ride in the cart | BUMPER |
| **Boulder** | Rolls down a fixed chute on a timer; knocks the ball | BOOM (a blast removes it) |
| **Geyser** | Launches a resting or rolling ball 10–15 m up on a cycle | AIR |
| **Lily pad** | A small platform on water; wobbles; a ball can rest on it | SKIP |
| **Waterfall / stream** | Carries a ball downstream to a fixed outflow | SKIP |
| **Sluice gate / drawbridge** | Opens and closes on a timer | Timing |
| **Windmill** | Blades block on a cycle | Timing |
| **Dune** | Soft sand slope; the ball slows and slides back | ROLL |
| **Gnome** | Silver or gold; hit for grit (6.3) | GRIT |

Every timed hazard shows its cycle as a ring and, with Caddie Book, on the flyover.

## 9. What carries over from Arcade, and what changes

| Area | Carries over | Changes |
|---|---|---|
| Ball physics (`ball.ts`), swing meter, putting | As is | Club table retuned to §3.2; punch and flop on every club |
| Course format, validator | As is | Multiple pin pockets and flags per hole; elevation-heavy terrain; new surfaces (rock, timber banks) |
| Entities, hazards, silly greens (`src/game/entities/`) | As is | New hazards (§8.2), gnomes, flags as entities |
| Enemies and combat (`src/game/enemies/`) | Plover, gopher, geese, Groundskeeper, the combat swing | New critters; intent markers; Groundskeeper becomes one of 6 bosses |
| Roam, pickups | As is | Fewer pickups; secret flag glints |
| Run state (`run.ts`) | Bank (as grit), coins, bag, wear, balls, seeds, daily | Adds the act map, node position, charms, curses, core ball, tags, keys, style; no auto-draft |
| Items, modifiers, offers | `items.json`, `applyModifiers`, draft and shop offers | Items gain tags and triggers; a trigger engine on ball events; hyperbolic stacking; prices and rerolls |
| Generator (`generator.ts`) | Seeding, `hashSeed`, daily, styles | Replaced by archetype kits + probabilistic slots + bot proof of each flag |
| Meta (`meta.ts`) | Unlocks, stats, best daily | Deed unlocks, collection book, golfers, handicap ladder, leaderboard |
| Flow (`flow.ts`) | States for draft, shop, roam, combat, run over | New: map, event, clubhouse, boss intro |
| Hook and test bot | As is | Bot plays any flag; batch run simulation for balance |
| Casual and Real modes | — | Removed from Medium Golf (the fork is one mode); the old golf-game repo keeps them |

## 10. Milestones

Each milestone ends with a playable build, tests passing, and evidence in
`production/qa/evidence/`.

| # | Milestone | Done when |
|---|---|---|
| **M0** | **Medium fun test** | Club table retuned (§3.2) with punch and flop. **3 hand-made compact, hilly holes, each with 3 flags** (targets, prizes as placeholders). Grit by flag (2.2). Plays-as to each flag. The bot pars each Home flag. **Decision point: are short dense holes with multiple flags fun on the current meter?** |
| M1 | Hole kits | Archetype kit format, pin pockets, probabilistic hazard slots, mirroring. Generator v2 makes 6 archetypes. Bot proof sets targets and tiers (2.6). 1,000-seed property test: every hole valid, every flag proven, distinct routes |
| M2 | Run map and loop | Act map generation (4.1 rules), node screens (hole, shop, clubhouse, Lost & Found, locked), grit, coins, flag prizes, pity draft, run over and won, run save, seeds |
| M3 | Build engine | Tags and set bonuses, trigger engine, Style, charm slots. 12 charms, 4 core balls, 4 club variants, the 7 trick balls carried over plus 3 new. Tag HUD, animated item previews |
| M4 | Dense hazards and critters | Pipes, bumpers, mine carts, boulders, geysers, lily pads, gates, gnomes. Intent markers on all critters. New critters: squirrel, crab, seagull, mole. 12 archetypes |
| M5 | Elites, events, bosses | 6 elite modifiers, 15 events, 8 curses with conversions, 6 bosses with two phases, boss charms |
| M6 | Meta | Golfers, deed unlocks, collection book, handicap ladder, Easy Caddie, daily seed (one attempt), local leaderboard, stats |
| M7 | Content and balance | 75 items, 16 archetypes. Overnight bot runs with fixed policies; item win and pick rates; tuning pass; first-run onboarding |

### 3D models for Sculta
"Kept" means a mesh exists in the Arcade code and may be redone in Sculta for a common style.

| Group | Models |
|---|---|
| Golfers | Pro, Skimmer, Groundskeeper's Kid, Demolitionist (rigged; existing golfer rig as the base) |
| Clubs (stubby heads) | Stub Driver, Spoon, 4/6/8 iron (one iron head, scaled), Pitch, Lob, Putter; variants: Skipper Iron, Bumper Iron, Sky Lob, Boomerang Wood, Chipper, Pogo Driver, Rail Driver, Blaster Wedge, Croquet Mallet, Spade, Rusty Niblick; mod-socket attachments (tape, weight, spring, fuse) |
| Balls | 8 core balls; 10 trick balls (or one ball mesh with decals and trails) |
| Flags and greens | Flag and pin in 5 tiers (white, blue, purple, gold, secret green), prize icon plinth, cup rim, tee markers, gnome (silver, gold) |
| Terrain kit | Terrace walls (stone, timber), steps, ramp, cliff and rock set, quarry bench, dune, bowl rim, bridge, plank walkway |
| Hazards | Barrel (kept), trampoline (kept), sprinkler (kept), van (kept) and road, mine cart and rails, pipe ends and pipe, bumper rock, hay bale, boulder and chute, geyser vent, lily pad, waterfall lip, sluice gate, drawbridge, windmill |
| Critters | Plover, gopher, goose (kept, restyle), squirrel, crab, seagull and nest, mole and molehill, bat swarm |
| Bosses | Groundskeeper and mower (kept, restyle), Goose King (crown), Rival Pro (ghost golfer), the Gale (weather vane spirit), Mole Queen, Excavator (digger) |
| Biome props | Act 1: park trees, shrubs, benches, flower beds; Act 2: pines, marram grass, fences, marker post, lighthouse; Act 3: cacti, dead trees, quarry crane, timber props, lamps |
| Map and screens | Map nodes (flag, elite flag, pro shop hut, clubhouse, ? signpost, lost & found bin, padlock, boss plinths); shop counter scene; item icons rendered from the models |

## 11. Open questions
1. **Run length:** 3 acts at about 25 minutes, or also a 1-act "quick nine" (about 8 minutes)?
2. **Multi-flag reading:** this design reads the idea as several cups per hole, each with a shot
   target and prize, with the first cup sunk counting. Is that what you meant?
3. **Walking:** keep the free roam on short holes, or auto-walk and only stop for critters?
4. **Style score:** keep the trick-score layer, or keep score to strokes and flags only?
5. **How minigolf:** one windmill-and-pipes nod per act (as here), more, or none?
6. **Club wear:** keep it, or drop it now that holes are short?
7. **Touch input:** should phones be a target from M0?
