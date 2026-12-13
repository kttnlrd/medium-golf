# Roguelite research for Medium Golf

Research for `design/medium-golf-design.md`, done 14 Dec 2026. For each game: what it does, what
to steal, what to avoid, and what that means for a short-hole 3D golf roguelite.

**About the sources.** The links below were found and read for this note. Several primary
sources could not be fetched: GDC Vault needs an account, and NME, GameSpot and the Epic Store
blocked the fetch. Where a point comes from general knowledge of the game rather than a linked
page, it is marked **(gk)**. Treat (gk) numbers as approximate.

---

## 1. Deckbuilders and item roguelites

### Slay the Spire (Mega Crit, 2019)
**What it does.** Each act is a map of about 15 floors with branching paths that never go
backward. You start from one of 6 bottom nodes. Node types are monster, elite, shop, rest,
treasure, unknown (?) and boss. Elites always give a relic. Rests heal 30% or upgrade a card.
The first floors never have elites. Act 1 floor 9 is always a rest, and floor 6 is always a
treasure. The "?" table is anti-streak: the longer since your last event, the likelier the next
one is an event. The boss is shown from the start of the act. Boss relics are strong and come
with a real downside. Ascension adds one harder rule per level, for example elite rates going
from 8% to 16% after A1 (fan-documented).
**Design stance.** Balance came from metrics on every run. The aim was for cards to be
"reasonably viable, not equally powerful". One risk/reward tension is repeated at every scale:
the map, elites, removal, rests, skipping a card. Meta-progression unlocks variety, not power.

| Steal | Avoid |
|---|---|
| A branching map where the whole act is visible, so the run's shape is planned | Long acts (15 floors). A browser run needs about 6 nodes an act |
| Elites as an opt-in risk for a guaranteed relic | Card dilution. Our bag slots do the same job in a simpler way |
| Boss shown in advance, so you can build to counter it | Runs dying to RNG ("never saw the cards the build needed"). Use pity timers |
| Boss relics with a downside | |
| Ascension: one rule per level, unlocked by winning the level below | |
| Anti-streak tables for events and rarities | |
| Logging pick rates and win rates per item to balance | |

Sources: [GDC 2019 talk listing](https://gdconf.com/news/learn-slay-spires-successful-metrics-driven-approach-game-balancing-gdc-2019);
[Game Developer on the data approach](https://gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder);
[talk summary](https://briefread.pages.dev/en-GB/summary/slay-the-spire-metrics-driven-design);
[map and nodes analysis](https://saschb2b.github.io/game-mechanics/games/slay-the-spire/map-and-nodes);
[design tensions](https://saschb2b.github.io/game-mechanics/games/slay-the-spire/design-tensions);
[fan map-generation rules](https://kosgames.com/slay-the-spire-map-generation-guide-26769/).

### Balatro (LocalThunk, 2024)
**What it does.** Score is chips × mult. Jokers (about 150 in the pool, 5 slots) change the
rules of scoring. Every ante has three blinds: small, big and a boss. Boss blinds (about 30) each
apply a debuff to the run that you can see coming. The shop sells jokers, packs and vouchers.
A reroll costs $5 and rises (gk). Interest pays $1 for every $5 held, capped at $5. There are
8 stakes per deck, which gives a completion grid of 15 decks × 8 stakes. The collection shows the
jokers you have not found yet.
**Design stance.** Balance is tuned by feel. Jokers were added late, and at first the shop only
upgraded hands. Players already know poker hands, so the game needs little teaching.

| Steal | Avoid |
|---|---|
| Few slots (5) so each run commits to a direction | Pure number inflation with no feel. Our items must change the shot |
| Multiplicative scoring for the "number go up" moment, here as a Style score beside golf | Hard-to-read stacked scoring order. Golf has to stay readable at a glance |
| Interest: holding coins is a choice | |
| A boss rule shown ahead that counters some builds | |
| A collection book with unknown items shown as silhouettes | |
| Deck × stake grid as long-term goals (golfer × handicap) | |
| A familiar base: golf's par, birdie and bogey are our poker hands | |

Sources: [Game Informer interview](https://www.gameinformer.com/interview/2024/03/21/balatro-was-almost-called-joker-poker-and-other-details-from-its-creator);
[Rogueliker interview](https://rogueliker.com/balatro-interview/);
[mechanics overview](https://saschb2b.github.io/game-mechanics/games/balatro/);
[design tensions](https://saschb2b.github.io/game-mechanics/games/balatro/design-tensions);
[PC Gamer on joker count](https://pcgamer.com/games/card-games/balatro-was-only-supposed-to-have-120-jokers-but-instead-of-correcting-a-publisher-mistake-localthunk-just-made-30-more-of-them).

### Hades (Supergiant, 2020)
**What it does.** Each god offers boons in a themed family. Zeus is lightning, for example, and
Poseidon is knockback. You choose 1 of 3. Duo boons need boons from two gods (gk), so they show a
build "clicking". Some currency is lost on death and some buys permanent upgrades. Story moves on
with each death. After the first clear, the Pact of Punishment opens: about 15 toggleable
conditions, each worth 1 to 3 Heat, with rewards per Heat level. It was inspired by StS
Ascension. God Mode makes you stronger after each failed run, as an accessibility option.

| Steal | Avoid |
|---|---|
| Themed families (gods = our synergy tags), so a pick says what build you are in | Large permanent power upgrades (Mirror of Night). They mute skill, which is the point of golf |
| Duo items that only appear once you own two tags: the "it clicked" moment | Heavy narrative. A browser game cannot carry it |
| Pact-style difficulty: pick which rules to add | Rewards spread across many currencies |
| God Mode as an optional assist (+grit per loss, capped) | |
| Failure that still moves something forward (unlocks, collection) | |

Sources: [Wikipedia](https://en.wikipedia.org/wiki/Hades_(video_game));
[Pact of Punishment table](https://www.rpgsite.net/feature/10287-hades-pact-of-punishment-heat-modifiers-and-how-to-maximize-your-rewards);
[GDC podcast with Greg Kasavin](https://gdconf.com/news/roguelikes-and-narrative-design-hades-creative-director-greg-kasavin-gdc-podcast-ep-16);
[PC Gamer on boons finding new homes](https://www.pcgamer.com/games/roguelike/hades-2-lead-says-they-didnt-nerf-the-games-most-popular-boons-but-rather-found-new-homes-for-them-during-early-access-development).

### Risk of Rain 2 (Hopoo, 2020)
**What it does.** Items stack without limit, either linearly (Crowbar +75% a stack) or
hyperbolically, which gives diminishing returns (Tougher Times, Stun Grenade). The tiers are
common 36, uncommon 42, legendary 36, boss 25, lunar 20 and void 14. Lunar items are strong with
a stated cost (gk). Shaped Glass doubles damage and halves health. Brittle Crown gives gold on
hit and loses gold when you are hit. Void items corrupt their normal counterpart (gk).

| Steal | Avoid |
|---|---|
| Hyperbolic stacking for anything that tends toward 100% (accuracy, wind resistance) | Unlimited stacking. With slots we do not need it, and it breaks readability |
| Lunar-style items with a stated cost (our cursed and boss charms) | Pickups too small to read in a busy scene |
| Item colour = tier, consistently, everywhere | |

Sources: [RoR2 items list](https://riskofrain2.wiki.gg/wiki/Items).

### Vampire Survivors (poncle, 2022)
**What it does.** One input (move). The game is the choices. A weapon evolves when it is maxed
and its paired passive is owned. Runs last 30 minutes. Meta gold buys small stat boosts and
unlocks characters, and secrets drive discovery.

| Steal | Avoid |
|---|---|
| Evolutions: a known recipe gives the early run a long-term goal (our duo charms and club "tempering") | 30-minute single sessions with no break. Ours has natural stops between holes |
| Choices as the game: a simple base input (our swing) with depth in the build | Screen clutter |
| Secret unlock conditions as discovery | |

Sources: [evolution rules (PC Gamer guide)](https://pcgamer.com/vampire-survivors-evolve-weapons-evolutions-guide);
[PC Gamer on the creator](https://pcgamer.com/vampire-survivors-saved-its-creator-from-working-on-mobile-gambling-games).

### Dead Cells (Motion Twin, 2018)
**What it does.** Hybrid level design. The world layout is fixed by hand. Each biome has a
concept graph (length, special rooms, how labyrinthine it is, entrance-to-exit distance).
Hand-made room tiles fill the graph by brute-force matching. Monster count comes from combat-tile
length, 1 per 5 tiles, and dangerous monsters count as 10. There are rules for open space and no
repeats.

| Steal | Avoid |
|---|---|
| **Hand-made hole kits, procedural fill.** This is the core change to our generator | Fully procedural holes. Golfie's reviewers found them "arbitrary and directionless" |
| Per-biome rules (Links: more wind and pots; Quarry: more ledges and carts) | |
| Hazard budget per hole by length and tier, with "dangerous ones count more" | |

Sources: [The level design of Dead Cells (deepnight)](https://deepnight.net/tutorial/the-level-design-of-dead-cells-a-hybrid-approach/);
[Game Developer copy](https://www.gamedeveloper.com/design/building-the-level-design-of-a-procedurally-generated-metroidvania-a-hybrid-approach-).

### Spelunky (Derek Yu, 2008/2012)
**What it does.** A 4×4 room grid with a guaranteed solution path. Each room type has 8 to 16
hand templates. "Probabilistic tiles" roll per tile (25% pushblock, 33% spike, 50/50 block).
5×3 obstacle chunks are picked from several options. Rooms mirror at random. The daily
challenge gives one attempt per day on a shared seed (gk).

| Steal | Avoid |
|---|---|
| Guaranteed path first, decoration second: every cup has a proven route | Unreadable deaths from things you could not see. Golf needs the whole hole readable from the tee |
| Probabilistic slots inside a hand-made template | |
| Mirroring for cheap variety | |
| One-attempt daily on a shared seed | |

Sources: [Spelunky generator lessons (Tiny Subversions)](https://tinysubversions.com/spelunkyGen2/);
[part 1](https://tinysubversions.com/spelunkyGen);
[GamesRadar retrospective](https://gamesradar.com/spelunky-retrospective).

### Into the Breach (Subset, 2018)
**What it does.** Every enemy shows its intent before acting, so each turn is a solvable puzzle.
The team "would sacrifice cool ideas for the sake of clarity every time" and cut weapons that
playtesters could not read. Tooltips are animated demos, not text.

| Steal | Avoid |
|---|---|
| **Telegraphed intent** for every critter and timed hazard (where it goes, when) | Mechanics that need a paragraph to explain |
| Animated item previews: show the ball doing the thing | |
| A clarity test for every item: if the shot preview cannot show it, redesign it | |

Sources: [Game Developer: clarity over cool ideas](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-);
[GDC 2019 postmortem listing](https://www.gdcvault.com/play/1025772/);
[80.lv talk write-up](https://80.lv/articles/gdc-2019-an-inside-look-at-into-the-breach).

### Cobalt Core (Rocket Rat, 2023)
**What it does.** Movement is a resource that can be saved for a big turn. Three crew members
each bring their own card pool with a personality (Riggs' random moves, Drake's heat). Numbers
stay small, drones have 1 HP, and there is no meta currency. The test for a rule: "if a rule
would be a drag to explain to a friend on board game night, it wasn't good enough."

| Steal | Avoid |
|---|---|
| Characters as card pools: each golfer adds their own items to the pool | Too many tiny sub-systems |
| Small numbers (strokes, coins in tens) | |
| Positioning as a resource: lie and angle matter as much as distance | |
| The board-game-night test | |

Sources: [Game Developer on movement](https://gamedeveloper.com/design/how-cobalt-core-makes-movement-as-exciting-as-fighting-in-its-roguelike-deckbuilder-combat);
[10 Turns interview](https://turnbasedlovers.com/10-turns-interview/with-cobalt-core-devs/).

### Inscryption (Daniel Mullins, 2021)
**What it does.** It grew from a jam built on "sacrifices must be made". Sacrifice is the cost
of power. Bosses change the rules of the board (gk). Low resolution forced iconography over
card text.

| Steal | Avoid |
|---|---|
| Sacrifice as a cost: give up a club or max grit for a big item (events) | Meta-narrative tricks. Out of scope |
| Bosses that change the rules mid-hole (phases) | |
| Icons over text | |

Sources: [Game Developer: how the jam became Inscryption](https://www.gamedeveloper.com/design/how-game-jam-sacrifices-became-inscryption);
[Game Rant interview](https://gamerant.com/inscryption-interview-horror-genre-medium-blending-world-design/).

## 2. Physics and ball roguelites (the closest relatives)

### Peglin (Red Nexus, 2022–24)
**What it does.** Peggle meets Slay the Spire. Orbs are the deck and relics are passives.
Coins come from specific pegs. The devs kept an "infinite" combo because it is hard to assemble:
"games like this need to have a way to go infinite". Procedural boards were their biggest
balance problem. Cruciball is the ascension ladder (gk).

| Steal | Avoid |
|---|---|
| Physics randomness is fine if aim is skill and the outcome is visible | Boards too random to plan. Our holes must be readable |
| Rare broken combos are allowed when hard to assemble | |
| Targets on the board that pay (our gnomes and bonus cups) | |

Sources: [Indiecator dev interview](https://indiecator.org/2023/08/31/so-i-talked-to-the-peglin-developers-peglin-revisited/);
[Shacknews interview](https://shacknews.com/article/127914/peglin-developer-talks-making-the-game-with-a-four-person-team);
[Wikipedia](https://en.wikipedia.org/wiki/Peglin).

### Ballionaire (newobject, 2024)
**What it does.** A pachinko board where you place 145+ "triggers" and 55+ boons. Triggers placed
next to each other interact more, so the board's layout is the build. Offers are random each
round.

| Steal | Avoid |
|---|---|
| Spatial synergy: where things are matters (charms that react to hazards on the hole) | Fully autonomous play. Golf must stay hands-on |
| Event-driven items ("when the ball hits X, do Y") as the item engine | |

Sources: [PC Gamer review](https://pcgamer.com/games/roguelike/ballionaire-review);
[Rogueliker early access review](https://rogueliker.com/ballionaire-early-access-review/).

### Ball x Pit (Kenny Sun, 2025)
**What it does.** Breakout meets Vampire Survivors. Balls fuse and evolve. Praised for fusion and
synergy, criticised for repetition and a slow start.

| Steal | Avoid |
|---|---|
| Fusing two balls into a third ("tempering" two trick balls) | Repetitive levels. Archetype variety is the cure |

Sources: [PC Gamer review](https://pcgamer.com/games/roguelike/ball-x-pit-review);
[GamesRadar review](https://www.gamesradar.com/games/roguelike/ball-x-pit-review).

## 3. Golf games

### Cursed to Golf (Chuhai Labs, 2022)
**What it does.** A 2D side-on golf roguelike. Each hole starts with 5 shots. Silver idols give
+2 shots and gold +4. Hitting them is the main risk/reward. Ace Cards (20+) are one-use: a
mulligan, a U-turn mid-flight, a lead ball, a guided rocket ball. Unstored cards are lost on
death. About 70 hand-made holes are drawn per biome. Optional cursed holes restrict aim. Boss
"scouts" race you, and beating one is a permanent reward. Over the shot count, you go back to
the start.
**Reception.** Level design praised: hazards "deftly placed to make you really stop and think".
Criticised: "zoomed in way too far, you often can't see where to go"; the growing shot count
works against golf's single perfect shot; failing a hole feels harsh; slow pace.

| Steal | Avoid |
|---|---|
| **Shot idols → our Gnomes:** targets that give strokes back, placed in risky spots | Losing the whole run to one bad hole with no buffer. Our grit bank absorbs it |
| Ace-card verbs that change the flight (mid-air U-turn, rocket, lead) | A camera that hides the target. The tee flyover and overview are a must |
| Hand-made holes drawn from a pool per biome | Shot counts so generous that one perfect shot stops mattering |
| Boss as a race against a rival golfer | |

Sources: [Wikipedia](https://en.wikipedia.org/wiki/Cursed_to_Golf);
[Nintendo Life review](https://www.nintendolife.com/reviews/switch-eshop/cursed-to-golf);
[AV Club review](https://www.avclub.com/cursed-to-golf-review);
[God is a Geek review](https://www.godisageek.com/reviews/cursed-to-golf-review/);
[NME interview with Liam Edwards](https://www.nme.com/features/cursed-to-golfs-liam-edwards-tells-all-on-his-roguelike-golf-game-3033923) (not fetchable).

### Golfie (Yogscast/Stupid Pixel, 2022 EA)
**What it does.** Roguelike deckbuilding minigolf over 18 holes. The basic shot is weak, so cards
give power shots, lobs, curves, teleports and jetpacks. Post-shot cards, such as a parachute, act
while the ball is moving. Playing too many cards overheats you. Blue crystals give a card pick of
3 and red crystals a perk. Vending machines sit on the course. Over par or out of bounds drains
energy.
**Reception.** Card ideas and post-shot abilities praised. Criticised: procedural holes are
"arbitrary and directionless"; physics inconsistent; out of bounds costs far more than the coin
rewards, so it plays as "survival, not deckbuilding"; the base shot is too simple.

| Steal | Avoid |
|---|---|
| **In-flight verbs** (tap to parachute, boost, brake) | Procedural holes with no shape. Use archetype kits |
| Pickups and shops placed on the course as detours | Penalties out of proportion to rewards |
| | A weak base shot. Our swing meter is the skill, so items add to it rather than replace it |

Sources: [Nook Gaming review](https://www.nookgaming.com/golfie-review/);
[NME feature](https://www.nme.com/features/golfie-adds-a-fun-roguelike-twist-to-the-worst-sport-ever-created-3242533) (not fetchable);
[Prima preview](https://primagames.com/featured/golfie-preview-hitting-the-links-and-shuffling-the-deck).

### ROGOLF (2026)
**What it does.** A minigolf roguelite in an office tower. Each floor has 3 courses and a score
target, or you are "fired". Each level has its own rule. Some help (coins remove a shot) and some
hurt (time limits, low visibility). Breaking a rule costs a ball, and retrying a hole costs a
ball. Between floors, access cards boost scoring (multiplier per bounce, points for long shots).
Reviewers compare its combos to Balatro.
**Reception.** Combos and courses praised. Criticised for erratic physics (balls stopping on
slopes), a camera that cannot rotate, and missing accessibility options such as a power meter.

| Steal | Avoid |
|---|---|
| A rule per hole shown up front | Physics that stop the ball on slopes. Our tested ball physics is an advantage |
| Scoring cards that reward bounces and long shots (our Style tags) | A fixed camera |

Sources: [GameGrin review](https://www.gamegrin.com/reviews/rogolf-review/);
[Ladies Gamers review](https://ladiesgamers.com/rogolf-review/);
[OpenCritic](https://opencritic.com/game/20367/rogolf).

### What the Golf? (Triband, 2019)
**What it does.** 300+ levels, nearly every one with a new twist on "get the thing in the hole".
The ball becomes a house, a car or a horse. GDC talk: "100 Trick Pony", on going from a gimmick to
hundreds of ideas tied together by one flick input.

| Steal | Avoid |
|---|---|
| Comedy from subverting the golf rule in one readable way per hole (our event holes and silly greens) | One-off gags with no repeat value. In a roguelite each twist must work many times |
| One input, many contexts | |

Sources: [GDC 2020 talk announcement](https://gdconf.com/news/learn-design-loads-levels-what-golf-way-gdc-2020);
[Road to the IGF](https://www.gamedeveloper.com/business/road-to-the-igf-triband-s-i-what-the-golf-i-);
[Wikipedia](https://en.wikipedia.org/wiki/What_the_Golf%3F).

### Others found (2024–2026)
| Game | Note | Source |
|---|---|---|
| Golftacular! (Both Good Games, Aug 2026) | Party minigolf. Items stop the ball early, give direct control (Run and Jump) or place portals. "Hole in zero" puzzles. Not a roguelite, but a strong in-flight item vocabulary | [Xbox Wire](https://news.xbox.com/en-us/2026/08/31/hole-in-zero/) |
| On the Green: Endless Golf (Jamopolis, Dec 2026) | The bag is the deck. A d6 roll per swing, 50+ club cards in 6 tiers, a Pro Shop between matches, 10 biomes. Terrain changes each club's distance curve | [Steam](https://store.steampowered.com/app/5322380/) |
| Golf 2 (Ryan Tytka, coming soon) | Deckbuilder with 100+ cards (clubs, abilities, balls, caddies), rivals per course, a Pro Shop that previews the next course | [Steam](https://store.steampowered.com/app/3995620) |

**Gap in the market.** Every golf roguelite found is 2D, card-driven or minigolf. None is a 3D
physics golf game where the build changes the real flight of the ball on hilly, dense holes.
That is Medium Golf's slot.

## 4. Meta-progression

| Model | Example | Verdict for Medium Golf |
|---|---|---|
| Variety only (unlock items, characters, ladders) | Slay the Spire, Balatro, Cobalt Core (none at all) | **Yes.** Skill stays the point |
| Variety + permanent power | Hades, Rogue Legacy, Dead Cells | Only as an opt-in assist (God-Mode style) |
| Knowledge | Spelunky | Free with hand-made hole kits: players learn archetypes |

The commentary agrees on the trade-off: horizontal unlocks carry less balance risk; vertical
upgrades motivate but "trivialise the run-level challenge" if tuned high.
Sources: [Gamebrief glossary](https://www.gamebrief.net/glossary/meta-progression);
[GMTK: Roguelikes, persistency and progression (transcript)](https://amara.org/subtitles/7doGHxwrhRpX/en/1/download/Roguelikes%20Persistency%20and%20Progression%20%20Game%20Makers%20Toolkit.en.txt) (not fetchable);
[Moonlighter 2 progression analysis](https://saschb2b.github.io/game-mechanics/games/moonlighter-2/progression).

## 5. Patterns judged for Medium Golf

| Pattern | Seen in | Judgement for short, hilly 3D golf |
|---|---|---|
| Branching act map, boss visible | StS, Hades | **Take.** 6 nodes an act plus a boss. The map shows hole archetype and cup rewards |
| One central tension at every scale | StS | **Take.** Strokes are both health and the price of ambition (cups, gnomes, elites) |
| Items as verbs, not stats | Golfie, Cursed to Golf, Golftacular | **Take; it is the core.** Every rare item adds or changes a shot verb |
| Themed families and duo items | Hades, TFT-like traits | **Take.** 8 synergy tags; duo charms appear at 2 + 2 |
| Few slots | Balatro (5 jokers) | **Take.** Bag 6 clubs, 5 charms, 3 trick balls |
| Hyperbolic stacking for capped stats | RoR2 | **Take** for accuracy, wind and wear |
| Items with a stated cost | RoR2 lunar, StS boss relics, Hades | **Take** as cursed charms and boss charms |
| Telegraphed intent | Into the Breach | **Take.** Every critter and timed hazard shows when and where |
| Hand-made templates, procedural fill | Dead Cells, Spelunky | **Take.** The generator becomes archetype kits with probabilistic slots, proven by the bot |
| Score multiplier engine | Balatro, ROGOLF | **Take, light.** Style points from trick events. A second score, never the fail state |
| Shot-restoring targets | Cursed to Golf idols | **Take** as gnomes |
| Interest economy | Balatro | **Take, small.** +1 per 10 coins, cap +3 |
| Pact or ascension ladder | StS, Hades, Balatro stakes | **Take** as a linear Handicap ladder; the Pact menu later |
| One-attempt daily | Spelunky | **Take**, local only |
| Permanent power meta | Hades, Rogue Legacy | **Reject**, except the opt-in assist |
| Full procedural holes | Golfie | **Reject** |
| Infinite combos | Peglin | **Allow** rare, hard-to-assemble ones. Cap the stroke refunds so they cannot farm the bank |
| Heavy narrative | Hades, Inscryption | **Reject** for scope. Flavour text only |
