# The Sculta models

The game's low-poly props, trees, rocks, creatures, clubs, ball and the stylised golfer are
written as small scripts and built into GLB files. Nothing is drawn by hand: change a script,
run `npm run models`, and the model, its preview and its manifest entry are rebuilt the same way
every time.

```
assets-src/sculta/<name>.sculta     the script (ours; one per model)
assets-src/sculta/_palette.sculta   the shared colours, put in front of every script
tools/sculta/build.mjs              npm run models: script -> GLB
assets/models/<name>.glb            what the game loads (bundled into the single file)
assets/models/manifest.json         triangles, size and part pivots per model (the game reads it)
production/qa/evidence/sculta/      previews/ (Sculta's own render), models/ and game/ (screenshots)
src/render/models.ts                the runtime loader
```

## Sculta

[Sculta](https://github.com/wrong-nebula/sculta) is a command-line modeller: a script of
primitives (box, cyl, cone, ell, torus, pipe, tube, loft, extrude2d, ...), booleans and
transforms is evaluated into a watertight mesh and exported as GLB with its materials, node
names and pivots. It is GPL-3.0-or-later. It is a build tool only: its source is not in this
repository and none of it ships in the game; the models made with it are our own work.

Build it once, beside the checkout (Rust stable; it has no build script and few dependencies):

```
git clone https://github.com/wrong-nebula/sculta ../_tools/sculta
cd ../_tools/sculta
cargo build --release -p sculta-cli       # target/release/sculta(.exe), "sculta 0.4.6"
```

`tools/sculta/build.mjs` looks for it at `$SCULTA_BIN`, else
`../_tools/sculta/target/release/sculta(.exe)`. The models were made with 0.4.6.

Sculta's own documentation is in its repository (`docs/`, `SKILL.md`) and in the CLI (`sculta help`, `sculta spec --topic <topic>` for the Sculta-Pipe language). What matters most
here:

- **Axes.** Sculta is Z-up: +X is the model's front, +Y its left, +Z up. The GLB export turns
  it to glTF's Y-up: Sculta (x, y, z) becomes (x, z, -y) in the game.
- **Parts.** With `--scene` each top-level mesh variable becomes a named node (a part).
  Variables starting with `_` are helpers and are not exported; nor are numbers and tuples.
- **Pivots.** `m | pivot((x, y, z))` sets the part's node origin (its hinge) without moving the
  mesh. Use it for anything the game turns (a wing, a neck, a mat, a mower's driver).
- **Materials.** `m | mat("name", color=(r, g, b))`, colours in sRGB 0..1. Use the palette's
  defs (`stone(m)`, `leaf_a(m)`, ...) instead, so every model shares the same colours.
- **Shading.** `flat()` (in the palette) makes every face flat. `vcolor(low=, high=, axis=z,
  multiply=true)` adds a vertex-colour gradient, multiplied with the material colour by the game.
- **Strict.** `sculta eval --strict` fails on a mesh that is not watertight and manifold;
  the build always uses it.
- **Language limits** found so far: no nested list comprehensions (write the pairs out:
  `for (x, y) in LIST`), no list indexing, and a loop variable named like an axis keyword
  (`y`) clashes with `axis=y`.

## Writing a model

1. Make `assets-src/sculta/<name>.sculta`. Start with a comment saying what it is, its size,
   and its parts and pivots if the game moves any (see `trampoline.sculta`, `goose.sculta`).
2. Model in **metres**, Z-up, front +X, with the **origin where it touches the ground** (the
   centre of its footprint), so the game places it with its ground height and no offset.
   Exceptions: the clubs (origin at the grip's end, see below) and the cup rim (unit radius,
   the game scales it to the cup).
3. Colour every mesh with a palette def. Add a colour to `_palette.sculta` only if no existing
   one will do; keep the look: bright and saturated, no pure black or white (docs/art-style.md).
4. Keep it low: tens to a few hundred triangles for a prop, a thousand or so for a tree or a
   creature. Low `segs` (5 to 10 round a cylinder) reads best flat-shaded.
5. `npm run models -- --only <name>` and look at
   `production/qa/evidence/sculta/previews/<name>.png`; then in the game (below).
6. Use it from the game (`src/render/models.ts`) and keep the code-built version as the fallback.
7. Add or update its entry in `assets/provenance.yaml` (path, sha256, origin `you`, the tool
   line, date); `npm run models` changes the hash of any model it changes.

A part that the game recolours (the cart's `paint`, the trees' `leaf_*` and `pine_*`, the rocks'
`stone*`) is found by its **material name**, so keep those names.

## The build

```
npm run models                 build every model (about a minute)
npm run models -- --only a,b   build some
npm run models:check           build into .scratch/ and fail if anything differs from the
                               committed files (the build is deterministic)
npm run models:shots -- models close-ups and a contact sheet through the game's loader
npm run models:shots -- game   in-game shots (needs npm run build:single first)
```

Per model the build: puts the palette in front of the script, runs
`sculta eval --strict --scene --out <name>.glb --render <name>.png --size 448`, then with glTF
Transform drops normals, UVs and extras (the game draws the models flat-shaded and works
normals out from the faces), welds vertices, quantises positions to 16 bits
(`KHR_mesh_quantization`) and meshopt-compresses (`EXT_meshopt_compression`). The manifest
records each model's triangles, bytes, size and minimum corner (in the game's Y-up frame), and
each part's triangles and pivot. Scratch files go to `.scratch/sculta/` (ignored).

## In the game

`src/render/models.ts` loads every GLB once at boot (`loadModels()`, before the world is
built; the files are inlined into the single-file build through `import.meta.glob`). Then:

- `hasModel(name)`, `modelInfo(name)` (the manifest entry).
- `modelGeometry(name, {recolor, parts, exclude, origin})`: one merged geometry with the
  material colours (times any vertex colour) baked into vertex colours, flat normals. Use it
  with `modelMaterial()` and an `InstancedMesh` for anything there are many of (trees, rocks,
  bushes, tee markers).
- `modelRig(name, groups)`: a group per named set of parts, each at its pivot, for the
  animated ones (`groups = { wingL: ['wing_l', 'tip_l'] }`; unlisted parts go to `body`).

If a model is missing, or fails to load, or the flag is off, each caller falls back to its
code-built mesh. The flags (`data/config.json`, `render`):

- `models`: `sculta` or `procedural`; `?models=procedural` for one visit.
- `golferModel`: `sculta`, `realistic` or `simple`; `?golfer=` for one visit.

`document.body.dataset.models` says what loaded: `sculta`, `partial`, `failed` or `procedural`.

Where they are used: rocks and outcrops (`src/world/rocks.ts`), trees (`src/world/trees.ts`),
bushes and tee markers (`src/world/scenery.ts`), the flagstick and cup (`src/world/flag.ts`),
hazards (`src/view/entities/meshes.ts`), creatures (`src/view/enemies/meshes.ts`), the golfer,
clubs and ball in hand (`src/player/golferModel.ts`, `src/player/golferParts.ts`).

## The clubs

`club_driver`, `club_iron`, `club_wedge`, `club_putter`: the grip's end at the origin, the shaft
running down and out at the club's lie angle to the head, whose sole sits on the ground at
address; toe toward +X, face toward +Y (the target). The game turns the model onto the golfer's
club bone and scales it to the rig's club length (`assets/golfer/golfer.json`), so only the
proportions matter. Woods use the driver, pitching and sand wedges the wedge.

## The golfer

The stylised golfer is **rigid parts on the existing mocap skeleton**, not a skinned mesh.
`golfer.sculta` has one part per bone of the realistic golfer's rig (`assets/golfer/golfer.glb`,
CMU bone names), plus extra parts hung on a bone (`PART_BONE` in `golferParts.ts`: the belt,
collar, hair, eyes, cap, sleeves, soles). The game hides the rig's skinned meshes and hangs each
part on its bone, so every motion capture clip plays on him unchanged.

- An **axis part** (trunk, limbs, hands) is modelled about its joint with the bone running up
  +Z for the bone's length (the lengths are in the script's header), +X his front.
- A **world part** (`Head`, `LeftFoot`, `RightFoot`) is modelled as it stands when he stands
  upright, about its joint (the ankle is 0.09 m above the sole).
- In the script the parts are laid out on a grid for the preview; each part's pivot is its
  joint, which the game subtracts.

Why not a rigged mesh: Sculta has no skinning, and rigid parts on low-poly segments look the
same as auto-weighted skinning would, need no Blender round trip, and reuse every clip and the
retarget as they are. The cost: joints show as separate pieces when bent hard (elbows, knees),
which suits the style.

## Checking

`npm run models:shots -- models` renders each model on a turf disc through the runtime loader
(`tools/sculta/viewer/`, `?model=<name>&yaw=&pitch=`, `?sheet=1`). `npm run models:shots -- game`
opens the built game and shoots the hole, the props in place and the golfer at address, top and
finish, with a check-only camera (`data-shotcam` on the body, `src/view/play.ts`).
