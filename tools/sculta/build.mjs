#!/usr/bin/env node
// npm run models: builds every Sculta script in assets-src/sculta/ into a game model.
//
//   assets-src/sculta/<name>.sculta  ->  assets/models/<name>.glb
//                                        production/qa/evidence/sculta/previews/<name>.png
//                                        assets/models/manifest.json (triangles, size, parts)
//
// Each script is evaluated by the Sculta CLI (strict: watertight, manifold) with the shared
// palette (assets-src/sculta/_palette.sculta) put in front of it. The raw GLB is then made
// small: normals dropped (the game draws the models flat-shaded and works normals out from the
// faces), vertices welded, positions quantised to 16 bits, meshopt-compressed. Materials stay,
// one per palette colour: the game turns them into vertex colours (src/render/models.ts).
//
// Options: --only name[,name]  build some models only
//          --check             build into a scratch folder and fail if any output differs
//                              from the committed one (the pipeline is deterministic)
//
// The Sculta CLI is found at $SCULTA_BIN, else ../_tools/sculta/target/release/sculta(.exe)
// beside the checkout (docs/sculta-models.md: how to build it). Sculta is GPL-3.0; it is a
// build tool only and none of its code ships in the game.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SRC = join(root, 'assets-src/sculta');
const args = process.argv.slice(2);
const check = args.includes('--check');
const onlyArg = args.indexOf('--only');
const only = onlyArg >= 0 ? new Set(args[onlyArg + 1].split(',')) : null;
const OUT = check ? join(root, '.scratch/sculta/check/models') : join(root, 'assets/models');
const PREVIEWS = check ? join(root, '.scratch/sculta/check/previews') : join(root, 'production/qa/evidence/sculta/previews');
const WORK = join(root, '.scratch/sculta/work');

function findSculta() {
  const exe = process.platform === 'win32' ? 'sculta.exe' : 'sculta';
  const candidates = [process.env.SCULTA_BIN, join(root, '../_tools/sculta/target/release', exe)].filter(Boolean);
  for (const c of candidates) if (existsSync(c)) return c;
  throw new Error(`Sculta CLI not found (tried ${candidates.join(', ')}). Build it (docs/sculta-models.md) or set SCULTA_BIN.`);
}

/** Positions to 16-bit normalised integers; the node's transform takes the offset and scale
 * (KHR_mesh_quantization). A mesh used by more than one node, or a node with children, keeps
 * its floats. */
function quantise(doc) {
  const nodesOf = new Map();
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (mesh) nodesOf.set(mesh, [...(nodesOf.get(mesh) ?? []), node]);
  }
  let any = false;
  for (const [mesh, nodes] of nodesOf) {
    if (nodes.length !== 1 || nodes[0].listChildren().length) continue;
    const node = nodes[0];
    const r = node.getRotation(),
      s0 = node.getScale();
    if (r[0] || r[1] || r[2] || r[3] !== 1 || s0[0] !== 1 || s0[1] !== 1 || s0[2] !== 1) continue;
    const accessors = new Set(mesh.listPrimitives().map(p => p.getAttribute('POSITION')));
    if (accessors.size !== 1) continue;
    const pos = [...accessors][0],
      n = pos.getCount(),
      min = [Infinity, Infinity, Infinity],
      max = [-Infinity, -Infinity, -Infinity],
      v = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      pos.getElement(i, v);
      for (let k = 0; k < 3; k++) (min[k] = Math.min(min[k], v[k])), (max[k] = Math.max(max[k], v[k]));
    }
    const centre = min.map((m, k) => (m + max[k]) / 2),
      half = Math.max(1e-6, ...max.map((m, k) => (m - min[k]) / 2)),
      out = new Int16Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos.getElement(i, v);
      for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.round(((v[k] - centre[k]) / half) * 32767);
    }
    pos.setArray(out).setNormalized(true);
    const t = node.getTranslation();
    node.setTranslation([t[0] + centre[0], t[1] + centre[1], t[2] + centre[2]]).setScale([half, half, half]);
    any = true;
  }
  if (any) doc.createExtension(KHRMeshQuantization).setRequired(true);
}

/** Merges vertices with the same position (and colour) within each primitive. */
function weld(doc) {
  for (const mesh of doc.getRoot().listMeshes())
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION'),
        col = prim.getAttribute('COLOR_0'),
        idx = prim.getIndices(),
        n = pos.getCount(),
        key = new Map(),
        remap = new Uint32Array(n),
        keepPos = [],
        keepCol = [],
        v = [0, 0, 0],
        c = [0, 0, 0, 0];
      for (let i = 0; i < n; i++) {
        pos.getElement(i, v);
        let k = v.map(x => x.toFixed(6)).join(',');
        if (col) {
          col.getElement(i, c);
          k += '|' + c.map(x => x.toFixed(4)).join(',');
        }
        let j = key.get(k);
        if (j === undefined) {
          j = keepPos.length / 3;
          key.set(k, j);
          keepPos.push(...v);
          if (col) keepCol.push(...c.slice(0, col.getElementSize()));
        }
        remap[i] = j;
      }
      const tris = idx ? Array.from(idx.getArray(), i => remap[i]) : Array.from(remap);
      pos.setArray(new Float32Array(keepPos));
      if (col) col.setArray(new Float32Array(keepCol)).setNormalized(false);
      const count = keepPos.length / 3;
      const Arr = count > 65535 ? Uint32Array : Uint16Array;
      if (idx) idx.setArray(Arr.from(tris));
      else prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(Arr.from(tris)).setBuffer(pos.getBuffer()));
    }
}

async function optimise(io, rawPath) {
  const doc = await io.read(rawPath);
  // the raw file's facts first: each part's triangles, its pivot (the node's place in the
  // Sculta scene, in the game's frame: +Y up) and the model's bounds
  const parts = {};
  let tris = 0;
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    let t = 0;
    const p = node.getTranslation(),
      v = [0, 0, 0];
    for (const prim of mesh.listPrimitives()) {
      t += (prim.getIndices()?.getCount() ?? prim.getAttribute('POSITION').getCount()) / 3;
      const pos = prim.getAttribute('POSITION');
      for (let i = 0; i < pos.getCount(); i++) {
        pos.getElement(i, v);
        for (let k = 0; k < 3; k++) (min[k] = Math.min(min[k], v[k] + p[k])), (max[k] = Math.max(max[k], v[k] + p[k]));
      }
    }
    tris += t;
    parts[node.getName()] = { tris: t, pivot: p.map(x => +x.toFixed(4)) };
  }
  for (const mesh of doc.getRoot().listMeshes())
    for (const prim of mesh.listPrimitives()) {
      const n = prim.getAttribute('NORMAL');
      if (n) prim.setAttribute('NORMAL', null);
      for (const sem of prim.listSemantics()) if (sem.startsWith('TEXCOORD') || sem === 'TANGENT') prim.setAttribute(sem, null);
    }
  for (const a of doc.getRoot().listAccessors()) if (!a.listParents().some(p => p.propertyType !== 'Root')) a.dispose();
  // node extras (Sculta's per-part report) are not needed in the game
  for (const node of doc.getRoot().listNodes()) node.setExtras({});
  doc.getRoot().getAsset().extras = {};
  doc.getRoot().getAsset().generator = 'Sculta 0.4 + medium-golf tools/sculta/build.mjs';
  weld(doc);
  quantise(doc);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const glb = await io.writeBinary(doc);
  return { glb, parts, tris, size: min.map((m, k) => +(max[k] - m).toFixed(3)), min: min.map(x => +x.toFixed(3)) };
}

async function main() {
  const sculta = findSculta();
  const version = execFileSync(sculta, ['--version'], { encoding: 'utf8' }).trim();
  await MeshoptEncoder.ready;
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  for (const d of [OUT, PREVIEWS, WORK]) mkdirSync(d, { recursive: true });
  const palette = readFileSync(join(SRC, '_palette.sculta'), 'utf8');
  const names = readdirSync(SRC)
    .filter(f => f.endsWith('.sculta') && !f.startsWith('_'))
    .map(f => f.slice(0, -'.sculta'.length))
    .filter(n => !only || only.has(n))
    .sort();
  const manifestPath = join(root, 'assets/models/manifest.json');
  const manifest = existsSync(manifestPath) && only ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { models: {} };
  manifest.generator = `${version}; tools/sculta/build.mjs`;
  let failed = 0;
  for (const name of names) {
    const script = palette + '\n# ---- ' + name + '.sculta ----\n' + readFileSync(join(SRC, `${name}.sculta`), 'utf8');
    const scriptPath = join(WORK, `${name}.sculta`),
      raw = join(WORK, `${name}.raw.glb`),
      png = join(WORK, `${name}.png`);
    writeFileSync(scriptPath, script);
    for (const f of [raw, png]) rmSync(f, { force: true });
    try {
      execFileSync(sculta, ['eval', '--strict', '--scene', '--out', raw, '--render', png, '--size', '448', scriptPath], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
      failed++;
      console.error(`x ${name}: ${(e.stderr || e.stdout || e.message).toString().trim()}`);
      continue;
    }
    const r = await optimise(io, raw);
    writeFileSync(join(OUT, `${name}.glb`), r.glb);
    copyFileSync(png, join(PREVIEWS, `${name}.png`));
    manifest.models[name] = { tris: r.tris, bytes: r.glb.length, size: r.size, min: r.min, parts: r.parts };
    console.log(`  ${name.padEnd(18)} ${String(r.tris).padStart(5)} tris ${String(r.glb.length).padStart(6)} B  size ${r.size.join(' x ')} m`);
  }
  if (failed) {
    console.error(`${failed} model(s) failed`);
    process.exit(1);
  }
  // models in the manifest whose script is gone are dropped
  for (const n of Object.keys(manifest.models)) if (!existsSync(join(SRC, `${n}.sculta`))) delete manifest.models[n];
  manifest.models = Object.fromEntries(Object.entries(manifest.models).sort(([a], [b]) => a.localeCompare(b)));
  const text = JSON.stringify(manifest, null, 1) + '\n';
  if (check) {
    let diff = 0;
    for (const name of names) {
      const a = readFileSync(join(OUT, `${name}.glb`)),
        bPath = join(root, 'assets/models', `${name}.glb`);
      const same = existsSync(bPath) && createHash('sha256').update(a).digest('hex') === createHash('sha256').update(readFileSync(bPath)).digest('hex');
      if (!same) (diff++, console.error(`differs: assets/models/${name}.glb`));
    }
    if (!only && readFileSync(manifestPath, 'utf8') !== text) (diff++, console.error('differs: assets/models/manifest.json'));
    if (diff) process.exit(1);
    console.log(`check: ${names.length} model(s) match the committed ones`);
    return;
  }
  writeFileSync(manifestPath, text);
  const total = Object.values(manifest.models).reduce((s, m) => s + m.bytes, 0);
  console.log(`${names.length} model(s) built; all models ${Object.keys(manifest.models).length}, ${(total / 1024).toFixed(1)} KB`);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
