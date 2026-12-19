// The game's 3D models made with Sculta (assets/models/*.glb, built from assets-src/sculta/ by
// `npm run models`; docs/sculta-models.md). They are loaded once at boot, before the first
// hole's world is built (main.ts), and bundled into the single-file build like the golfer.
//
// Each model keeps one material per palette colour; here they become vertex colours, so every
// static prop draws with one flat-shaded material and can be instanced (trees, rocks, bushes):
//   modelGeometry(name)  the model as one geometry (Y up, origin at its ground contact, metres),
//                        for an InstancedMesh or a Mesh with modelMaterial()
//   modelRig(name, ...)  the model's named parts as pivoted groups, for things the game moves
//                        (wings, a neck, a sprinkler's head, the golfer's limbs)
// Both return null when the model is missing, failed to load, or models are off
// (render.models: "procedural", or ?models=procedural): the callers keep their code-built look
// as the fallback.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import MANIFEST from '../../assets/models/manifest.json';
import { CONFIG } from '../config';

type ModelName = keyof typeof MANIFEST.models;
interface PartInfo {
  tris: number;
  pivot: number[];
}

// the GLB files, as URLs (inlined as data URLs in the single-file build)
const URLS = import.meta.glob('../../assets/models/*.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const urlOf = (name: string): string | undefined => URLS[`../../assets/models/${name}.glb`];

const loaded = new Map<string, THREE.Object3D>();
let state: 'off' | 'loading' | 'ready' | 'failed' = 'off';
let settle: () => void = () => {};
const settled = new Promise<void>(r => (settle = r));

/** Resolves once loadModels has finished (loaded, failed or off): for things built after boot
 * (the golfer). */
export function whenModelsLoaded(): Promise<void> {
  return settled;
}

/** Whether the game should use the Sculta models: render.models in data/config.json, or
 * ?models=sculta|procedural in the address for one visit. */
export function modelsWanted(): boolean {
  const q = typeof location === `undefined` ? null : new URLSearchParams(location.search).get(`models`);
  return (q ?? (CONFIG.render as { models?: string }).models ?? `sculta`) !== `procedural`;
}

/** Loads every model (when wanted). Never rejects: a model that fails to load is left out and
 * its prop keeps the code-built look. <body data-models> says what happened. */
export async function loadModels(): Promise<void> {
  const tell = (v: string) => {
    if (typeof document !== `undefined`) document.body.dataset.models = v;
  };
  if (!modelsWanted()) {
    tell(`procedural`);
    settle();
    return;
  }
  state = `loading`;
  tell(`loading`);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const names = Object.keys(MANIFEST.models);
  const results = await Promise.allSettled(
    names.map(async name => {
      const url = urlOf(name);
      if (!url) throw new Error(`no file for model ${name}`);
      const gltf = await loader.loadAsync(url);
      gltf.scene.updateMatrixWorld(true);
      loaded.set(name, gltf.scene);
    }),
  );
  const bad = results.flatMap((r, i) => (r.status === `rejected` ? [`${names[i]}: ${String(r.reason)}`] : []));
  if (bad.length) console.warn(`models: ${bad.length} failed to load; their props keep the code-built look\n${bad.join(`\n`)}`);
  state = loaded.size ? `ready` : `failed`;
  tell(loaded.size === names.length ? `sculta` : loaded.size ? `partial` : `failed`);
  settle();
}

/** The model is loaded and models are on. */
export function hasModel(name: string): boolean {
  return state === `ready` && loaded.has(name);
}

/** The model's facts from the build (triangles, size, parts and their pivots). */
export function modelInfo(name: string): (typeof MANIFEST.models)[ModelName] | undefined {
  return (MANIFEST.models as Record<string, (typeof MANIFEST.models)[ModelName]>)[name];
}

/** The material every model draws with: vertex colours, flat-shaded, matte. */
export function modelMaterial(params: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  return cartoonFill(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0, ...params }));
}

/** The cartoon look's fill light: a share of the surface's own colour is added unlit, so the
 * side away from the sun stays bright and saturated (docs/art-style.md). */
export const CARTOON_FILL = 0.3;
export function cartoonFill<M extends THREE.Material>(material: M): M {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      `#include <emissivemap_fragment>`,
      `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * ${CARTOON_FILL.toFixed(2)};`,
    );
  };
  return material;
}

export interface GeometryOptions {
  /** Palette colours to change, by material name (a course style's foliage, a cart's paint). */
  recolor?: Record<string, THREE.ColorRepresentation | undefined>;
  /** Only these parts (by name), or all but these. */
  parts?: string[];
  exclude?: string[];
  /** Moves the geometry by minus this point (a part's pivot). */
  origin?: THREE.Vector3Like;
}

const col = new THREE.Color(),
  vtx = new THREE.Vector3();

/** One mesh of a loaded model as flat, non-indexed float geometry with a colour attribute: its
 * world matrix (dequantisation and the part's place) applied, the material's colour times
 * any vertex colour, recoloured where asked. */
function flatPiece(mesh: THREE.Mesh, opts: GeometryOptions): THREE.BufferGeometry {
  const src = mesh.geometry,
    pos = src.getAttribute(`position`),
    vc = src.getAttribute(`color`),
    index = src.getIndex(),
    n = index ? index.count : pos.count,
    material = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial,
    re = opts.recolor?.[material.name],
    base = re !== undefined ? new THREE.Color(re) : material.color.clone(),
    out = new Float32Array(n * 3),
    colors = new Float32Array(n * 3),
    o = opts.origin;
  for (let k = 0; k < n; k++) {
    const i = index ? index.getX(k) : k;
    vtx.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (o) vtx.set(vtx.x - o.x, vtx.y - o.y, vtx.z - o.z);
    out[k * 3] = vtx.x;
    out[k * 3 + 1] = vtx.y;
    out[k * 3 + 2] = vtx.z;
    col.copy(base);
    if (vc) col.multiply(new THREE.Color(vc.getX(i), vc.getY(i), vc.getZ(i)));
    colors[k * 3] = col.r;
    colors[k * 3 + 1] = col.g;
    colors[k * 3 + 2] = col.b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute(`position`, new THREE.BufferAttribute(out, 3));
  g.setAttribute(`color`, new THREE.BufferAttribute(colors, 3));
  return g;
}

/** The meshes of a model with their part (node) names. */
function meshesOf(name: string): { part: string; mesh: THREE.Mesh }[] {
  const scene = loaded.get(name);
  if (!scene) return [];
  const out: { part: string; mesh: THREE.Mesh }[] = [];
  scene.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    // a node with a mesh of several primitives loads as a group of meshes: the part is the node
    const part = m.parent && m.parent !== scene && !m.name ? m.parent.name : m.name;
    out.push({ part: part.replace(/_\d+$/, ``) in partsOf(name) ? part.replace(/_\d+$/, ``) : part, mesh: m });
  });
  return out;
}

function partsOf(name: string): Record<string, PartInfo> {
  return (modelInfo(name)?.parts ?? {}) as Record<string, PartInfo>;
}

/** The model (or some of its parts) as one flat-shaded geometry with vertex colours, in the
 * model's frame (metres, +Y up, origin at the ground contact, facing +X); null if not loaded.
 * A new geometry each call: the caller owns (and disposes) it. */
export function modelGeometry(name: string, opts: GeometryOptions = {}): THREE.BufferGeometry | null {
  if (!hasModel(name)) return null;
  const pieces = meshesOf(name)
    .filter(({ part }) => (!opts.parts || opts.parts.includes(part)) && !opts.exclude?.includes(part))
    .map(({ mesh }) => flatPiece(mesh, opts));
  if (!pieces.length) return null;
  const g = pieces.length === 1 ? pieces[0] : mergeGeometries(pieces);
  if (pieces.length > 1) for (const p of pieces) p.dispose();
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** A rig: the model's parts as groups placed at their pivots, each holding one mesh. */
export interface ModelRig {
  /** The model's frame (origin at its ground contact); the groups are its children. */
  root: THREE.Group;
  /** Each group by name: turn or hide it about its pivot. */
  parts: Record<string, THREE.Group>;
  /** The one material the rig's meshes share (its own: a hit flash or a fade is safe). */
  material: THREE.MeshStandardMaterial;
}

/** The model's parts in groups that move. `groups` names each group and the Sculta parts that
 * go into it (the first part's pivot is the group's); parts in no group go into `body`, pivoted
 * at the origin. Null if the model is not loaded. */
export function modelRig(name: string, groups: Record<string, string[]> = {}, opts: Omit<GeometryOptions, `parts` | `exclude` | `origin`> & { material?: THREE.MeshStandardMaterial } = {}): ModelRig | null {
  if (!hasModel(name)) return null;
  const info = partsOf(name),
    grouped = new Set(Object.values(groups).flat()),
    all = Object.keys(info),
    rest = all.filter(p => !grouped.has(p)),
    material = opts.material ?? modelMaterial(),
    root = new THREE.Group(),
    parts: Record<string, THREE.Group> = {};
  root.name = name;
  const list: [string, string[], number[]][] = Object.entries(groups).map(([g, ps]) => [g, ps, info[ps[0]]?.pivot ?? [0, 0, 0]]);
  if (rest.length) list.push([`body`, rest, [0, 0, 0]]);
  for (const [gname, ps, pivot] of list) {
    const origin = { x: pivot[0], y: pivot[1], z: pivot[2] },
      geo = modelGeometry(name, { ...opts, parts: ps, origin }),
      group = new THREE.Group();
    group.name = gname;
    group.position.set(origin.x, origin.y, origin.z);
    if (geo) {
      const mesh = new THREE.Mesh(geo, material);
      mesh.castShadow = true;
      mesh.name = `${name}:${gname}`;
      group.add(mesh);
    }
    root.add(group);
    parts[gname] = group;
  }
  return { root, parts, material };
}
