// The stylised golfer (render.golferModel 'sculta'): the Sculta model's parts (assets-src/sculta/
// golfer.sculta) hung rigidly on the bones of the realistic golfer's rig (assets/golfer/
// golfer.glb), whose skinned meshes are hidden. The motion capture plays on the same skeleton,
// so he animates with no skinning: each part turns with its bone. And the Sculta clubs, made to
// hang from the club bone in place of the code-built ones.
//
// Each part is modelled about its bone's joint (golfer.sculta's header): an "axis" part along
// the bone (+Y in the game's frame) with the golfer's front +X; a "world" part (the head, the
// feet) as it stands when he stands upright. Its turn on the bone is worked out once, from the
// rig in the idle clip's first frame, where he stands facing +X.
import * as THREE from 'three';
import { modelInfo, modelRig, modelGeometry, modelMaterial } from '../render/models';

/** Parts hung on a bone that is not their own name. */
const PART_BONE: Record<string, string> = {
  HipsBelt: `Hips`,
  Collar: `Spine1`,
  Hair: `Head`,
  Eyes: `Head`,
  Cap: `Head`,
  Button: `Head`,
  LeftArmSkin: `LeftArm`,
  RightArmSkin: `RightArm`,
  LeftSole: `LeftFoot`,
  RightSole: `RightFoot`,
};
/** Bones whose parts are modelled upright (not along the bone). */
const WORLD_BONES = new Set([`Head`, `LeftFoot`, `RightFoot`]);

/** Hangs the Sculta golfer's parts on the rig. Call with the rig posed in the idle clip's first
 * frame and its root unturned (he faces +X). Returns the parts' material (for the fades), or
 * null when the model is not loaded. */
export function dressGolfer(rig: THREE.Object3D, root: THREE.Object3D): THREE.MeshStandardMaterial | null {
  const info = modelInfo(`golfer`);
  if (!info) return null;
  const groups: Record<string, string[]> = {};
  for (const part of Object.keys(info.parts)) (groups[PART_BONE[part] ?? part] ??= []).push(part);
  const model = modelRig(`golfer`, groups, { material: modelMaterial({ roughness: 0.8 }) });
  if (!model) return null;
  root.updateMatrixWorld(true);
  const rootQ = root.getWorldQuaternion(new THREE.Quaternion()),
    boneQ = new THREE.Quaternion(),
    front = new THREE.Vector3(),
    axis = new THREE.Vector3(0, 1, 0),
    side = new THREE.Vector3(),
    basis = new THREE.Matrix4();
  for (const [name, group] of Object.entries(model.parts)) {
    const bone = rig.getObjectByName(name);
    if (!bone) {
      console.warn(`golfer: no bone ${name} for its part`);
      continue;
    }
    bone.getWorldQuaternion(boneQ);
    const toBone = boneQ.clone().invert();
    if (WORLD_BONES.has(name)) {
      // upright as he stands: the root's frame, in the bone's
      group.quaternion.copy(toBone.multiply(rootQ));
    } else {
      // along the bone (its +Y), the part's front (+X) toward his front as near as it can be
      front.set(1, 0, 0).applyQuaternion(rootQ).applyQuaternion(toBone);
      front.addScaledVector(axis, -front.dot(axis));
      if (front.lengthSq() < 1e-6) front.set(0, 0, 1).applyQuaternion(rootQ).applyQuaternion(toBone).addScaledVector(axis, -front.dot(axis));
      front.normalize();
      side.crossVectors(front, axis);
      group.quaternion.setFromRotationMatrix(basis.makeBasis(front, axis, side));
    }
    group.position.set(0, 0, 0);
    for (const m of group.children) {
      (m as THREE.Mesh).castShadow = true;
      // one figure whose parts move with the pose; the bounds are the parts' own
      m.frustumCulled = false;
    }
    bone.add(group);
  }
  return model.material;
}

/** A Sculta club on the club bone: its grip end at the bone, the shaft along `shaft` (the bone's
 * frame) and as long as `length`, the head turned so its toe, sole and face line up with `toe`,
 * `up` and `face` (the bone's frame at address). Null when the model is not loaded. */
export function modelClub(
  name: `club_driver` | `club_iron` | `club_wedge` | `club_putter`,
  length: number,
  frame: { shaft: THREE.Vector3; up: THREE.Vector3; face: THREE.Vector3; toe: THREE.Vector3 },
  material: THREE.MeshStandardMaterial,
): THREE.Object3D | null {
  const geo = modelGeometry(name);
  if (!geo) return null;
  // the model's shaft: from the grip's end (its origin) to the head's hosel, the far end of the
  // shaft part
  const shaftGeo = modelGeometry(name, { parts: [`shaft`] })!;
  shaftGeo.computeBoundingBox();
  const p = shaftGeo.getAttribute(`position`),
    tip = new THREE.Vector3(),
    v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) if (v.fromBufferAttribute(p, i).lengthSq() > tip.lengthSq()) tip.copy(v);
  shaftGeo.dispose();
  const modelLen = tip.length(),
    modelShaft = tip.clone().normalize();
  // first the model's address frame (toe +X, up +Y, face -Z) onto the bone's, then the small
  // turn about the grip that lays its shaft exactly on the bone's shaft
  const toeH = frame.toe.clone().addScaledVector(frame.up, -frame.toe.dot(frame.up)).normalize(),
    faceH = frame.face.clone().addScaledVector(frame.up, -frame.face.dot(frame.up)).normalize(),
    q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(toeH, frame.up, faceH.clone().negate())),
    now = modelShaft.clone().applyQuaternion(q);
  q.premultiply(new THREE.Quaternion().setFromUnitVectors(now, frame.shaft.clone().normalize()));
  const mesh = new THREE.Mesh(geo, material),
    g = new THREE.Group();
  mesh.quaternion.copy(q);
  mesh.scale.setScalar(length / modelLen);
  mesh.castShadow = true;
  g.add(mesh);
  return g;
}
