// Rocks: the hole's boulders and outcrops (`rocks` in the hole file) and the style's scatter
// (the Badlands). Where they stand and how big they are is the built course's (course.rocks,
// src/game/course.ts): the ball ricochets off them and the golfer walks round them, so the look
// and the physics are the same rocks. Drawn with the Sculta boulders (three variants, and the
// outcrop for the hole's big rocks; src/render/models.ts), one InstancedMesh per variant, or,
// with models off or missing, the code-built lumps in one instanced mesh.
import * as THREE from 'three';
import { createNoise3D } from 'simplex-noise';
import { mulberry32 } from '../game/rng';
import type { Course, Rock } from '../game/types';
import { hasModel, modelGeometry, modelMaterial } from '../render/models';

/** A placed rock at least this big (m) is drawn as an outcrop. */
const OUTCROP_FROM = 1.8;
const BOULDERS = [`rock_a`, `rock_b`, `rock_c`] as const;
/** The Badlands' red-brown stone, over the grey palette. */
const BADLANDS = { stone: `#8a6f55`, stone_lt: `#9d8062`, stone_dk: `#735a44`, moss: `#7d6b4c` };

/** The rocks as one group of instanced meshes, or null for a hole with none. */
export function createRocks(course: Course): THREE.Object3D | null {
  const rocks = course.rocks ?? [];
  if (!rocks.length) return null;
  if (BOULDERS.every(hasModel) && hasModel(`rock_outcrop`)) return modelRocks(course, rocks);
  return codeRocks(course, rocks);
}

function modelRocks(course: Course, rocks: Rock[]): THREE.Object3D {
  const rng = mulberry32(course.seed + 314),
    recolor = course.hole.style === `badlands` ? BADLANDS : undefined,
    group = new THREE.Group(),
    material = modelMaterial({ roughness: 0.95 }),
    byKind = new Map<string, { rock: Rock; a: number; b: number }[]>();
  group.name = `rocks`;
  rocks.forEach((r, i) => {
    const kind = r.placed && r.r >= OUTCROP_FROM ? `rock_outcrop` : BOULDERS[(i + Math.floor(r.rot * 7)) % 3],
      // a little variety in the footprint, never much wider than the collision sphere
      a = r.placed ? 0.95 + 0.15 * rng() : 0.9 + 0.3 * rng(),
      b = r.placed ? 0.95 + 0.15 * rng() : 0.9 + 0.3 * rng();
    byKind.set(kind, [...(byKind.get(kind) ?? []), { rock: r, a, b }]);
  });
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    at = new THREE.Vector3(),
    scale = new THREE.Vector3();
  for (const [kind, list] of byKind) {
    const geo = modelGeometry(kind, { recolor })!,
      mesh = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach(({ rock: r, a, b }, i) => {
      // the model's origin is its ground contact; a placed boulder stands taller (its collision
      // sphere sits higher: course.ts ROCK_SINK)
      at.set(r.x, r.y, r.z);
      scale.set(r.r * a, r.r * (r.placed ? 1.35 : 0.95), r.r * b);
      mesh.setMatrixAt(i, m.compose(at, q.setFromAxisAngle(up, r.rot), scale));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = kind;
    group.add(mesh);
  }
  return group;
}

/** The code-built lumps (models off or missing). */
function codeRocks(course: Course, rocks: Rock[]): THREE.InstancedMesh {
  const rng = mulberry32(course.seed + 314),
    noise = createNoise3D(rng),
    // the Badlands' red-brown; grey stone elsewhere
    badlands = course.hole.style === `badlands`;
  let geo: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position,
    v = new THREE.Vector3(),
    colors: number[] = [],
    c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // lumpy and squat, flattened toward the ground
    v.multiplyScalar(1 + noise(v.x * 1.3, v.y * 1.3, v.z * 1.3) * 0.28);
    v.y *= 0.62;
    pos.setXYZ(i, v.x, v.y, v.z);
    c.set(badlands ? `#8a6f55` : `#8d8a80`).multiplyScalar(0.75 + 0.35 * rng());
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute(`color`, new THREE.Float32BufferAttribute(colors, 3));
  geo = geo.toNonIndexed();
  geo.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }), rocks.length),
    m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    at = new THREE.Vector3(),
    scale = new THREE.Vector3();
  rocks.forEach((r, i) => {
    // drawn a little wider than the collision sphere is at the ground (0.85 r), never much more
    const a = r.placed ? 0.95 + 0.15 * rng() : 0.9 + 0.4 * rng(),
      b = r.placed ? 0.95 + 0.15 * rng() : 0.9 + 0.4 * rng();
    at.set(r.x, r.y - r.r * 0.15, r.z);
    // a placed boulder half as tall again (its collision sphere sits higher: course.ts ROCK_SINK)
    scale.set(r.r * a, r.r * (r.placed ? 1.5 : 1), r.r * b);
    mesh.setMatrixAt(i, m.compose(at, q.setFromAxisAngle(up, r.rot), scale));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = `rocks`;
  return mesh;
}
