// Scenery that only the Sculta models draw (src/render/models.ts): the tee markers either side
// of the tee, a little ahead of it, and bushes at the woods' edges in the rough. Neither touches
// the ball or the golfer. With models off (or these models missing) there is none, as before
// the models came.
import * as THREE from 'three';
import { mulberry32 } from '../game/rng';
import type { Course } from '../game/types';
import { foliageFor } from '../game/style';
import { modelGeometry, modelMaterial } from '../render/models';

/** Tee markers: this far either side of the tee and this far ahead of it, toward the pin (m). */
const MARKER_SIDE = 2.2,
  MARKER_AHEAD = 0.7;
/** Bushes: about one tree in this many gets one, this far from its trunk (m). */
const BUSH_EVERY = 3,
  BUSH_FROM = 2.4,
  BUSH_SPREAD = 1.8;

/** The scenery as one group (its meshes instanced), or null when there is none. */
export function createScenery(course: Course): THREE.Group | null {
  const group = new THREE.Group(),
    material = modelMaterial();
  group.name = `scenery`;
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0),
    at = new THREE.Vector3(),
    s = new THREE.Vector3();

  // ---- tee markers: either side of the tee, on the line across the way to the pin ----
  const markerGeo = modelGeometry(`tee_marker`);
  if (markerGeo) {
    const { tee, pin } = course.hole,
      len = Math.hypot(pin.x - tee.x, pin.z - tee.z) || 1,
      ux = (pin.x - tee.x) / len,
      uz = (pin.z - tee.z) / len,
      mesh = new THREE.InstancedMesh(markerGeo, material, 2);
    [-1, 1].forEach((side, i) => {
      const x = tee.x + ux * MARKER_AHEAD - uz * side * MARKER_SIDE,
        z = tee.z + uz * MARKER_AHEAD + ux * side * MARKER_SIDE;
      mesh.setMatrixAt(i, m.compose(at.set(x, course.heightAt(x, z), z), q.identity(), s.set(1, 1, 1)));
    });
    mesh.castShadow = true;
    mesh.name = `tee_markers`;
    group.add(mesh);
  }

  // ---- bushes: beside some trees, in the rough only ----
  const leaf = foliageFor(course.hole.style),
    bushGeo = modelGeometry(`bush`, leaf ? { recolor: { bush_a: leaf[1] } } : {});
  if (bushGeo) {
    const rng = mulberry32(course.seed + 4242),
      spots: THREE.Matrix4[] = [];
    for (const t of course.trees) {
      // every draw happens for every tree, so one tree's bush does not move another's
      const take = rng() < 1 / BUSH_EVERY,
        a = rng() * Math.PI * 2,
        d = (BUSH_FROM + rng() * BUSH_SPREAD) * Math.max(0.8, t.s),
        size = 0.75 + rng() * 0.6,
        turn = rng() * Math.PI * 2,
        tall = 0.85 + rng() * 0.3;
      if (!take || t.kind === `dead`) continue;
      const x = t.x + Math.cos(a) * d,
        z = t.z + Math.sin(a) * d;
      if (course.surfaceAt(x, z) !== `rough` || course.waterAt(x, z)) continue;
      spots.push(new THREE.Matrix4().compose(at.set(x, course.heightAt(x, z) - 0.05, z), q.setFromAxisAngle(up, turn), s.set(size, size * tall, size)));
    }
    if (spots.length) {
      const mesh = new THREE.InstancedMesh(bushGeo, material, spots.length);
      spots.forEach((sm, i) => mesh.setMatrixAt(i, sm));
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.name = `bushes`;
      group.add(mesh);
    } else bushGeo.dispose();
  }
  if (!group.children.length) {
    material.dispose();
    return null;
  }
  return group;
}
