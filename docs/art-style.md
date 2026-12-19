# Art style: toybox cartoon

Medium Golf looks like a toybox: chunky shapes, bright saturated colours, soft light.

## Colour
- The model palette is `assets-src/sculta/_palette.sculta`. Use its defs; add a colour only if
  none will do. Bright and saturated, no pure black or white. Dark parts are navy "ink"
  (`charcoal`), not black. Stone is lilac-grey, metal is pale blue chrome.
- The ground (rough, fairway, fringe, sand) is `MEADOW_GROUND` in `src/game/style.ts`; the green
  is in `src/render/glsl.ts`; water is in `src/world/water.ts`; sky and fog are `render` in
  `data/config.json`. An island hole has a band of sand where its ground meets the sea
  (`uBeach` in `GROUND_COLOR_GLSL`, the look only: the ball plays the surface under it).
- Hazards get their own strong colour so they read from the tee: cherry red and lemon for things
  that hurt, sky blue for water, warm yellow sand.

## Shape
- Chunky and rounded: big heads and hands, fat trunks, puffy canopies, oversized club heads.
  Nothing spindly. Keep it low-poly and flat-shaded.
- Gameplay sizes do not change (ball, cup, flagstick height, hazard footprints).
- `painted(m)` adds a darker base and lighter top; `sunlit(m)` is the softer version for foliage.

## Light
- Models add a share of their own colour unlit (`cartoonFill` in `src/render/models.ts`), so the
  shaded side stays bright.
- Tone mapping is Neutral (not ACES) so colours stay saturated; the bounce light is a light green.

## Do not
- Mute or grey a colour to make it "realistic".
- Use thin parts that vanish at playing distance.
- Bring in outside asset packs: every model is a Sculta script.
