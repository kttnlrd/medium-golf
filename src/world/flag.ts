// The cup, flagstick and a flag that turns downwind and flutters; scaled up with distance so
// it reads from the tee. The flutter is a wave along the cloth computed in the vertex shader
// from the time and wind speed (the same wave the original moved on the CPU each frame, its
// normals left flat as they were), so no vertex upload a frame.
import * as THREE from 'three';
import type { Course, HoleFlag, XZ } from '../game/types';
import { modelGeometry, modelMaterial } from '../render/models';
import { tierStyle } from '../game/medium';

export interface Flag {
  group: THREE.Group;
  update(t: number, wind: XZ, cameraPos: THREE.Vector3): void;
  /** The cup's radius in metres (the round's difficulty); the hole and its rim follow. */
  setCupRadius(radius: number): void;
}

/** Medium Golf's look for one flag: its cloth colour, the target on the cloth, the prize over
 * the cup. */
export interface FlagLook {
  pin: XZ;
  cloth: string;
  ink: string;
  target: number;
  prize: string;
  prizeKind: string;
}

/** The hole's flags: the one red flag, or on a Medium Golf hole one per flag (each in its
 * tier's colour with its target on the cloth and its prize over the cup), as one Flag. */
export function createFlags(course: Course): Flag {
  const flags: HoleFlag[] | undefined = course.hole.flags;
  if (!flags?.length) return createFlag(course);
  const all = flags.map(f => {
    const st = tierStyle(f.tier);
    return createFlag(course, { pin: f.pin, cloth: st.cloth, ink: st.ink, target: f.target, prize: f.prize.label, prizeKind: f.prize.kind });
  });
  const group = new THREE.Group();
  for (const f of all) group.add(f.group);
  return {
    group,
    update(t, wind, cameraPos) {
      for (const f of all) f.update(t, wind, cameraPos);
    },
    setCupRadius(radius) {
      for (const f of all) f.setCupRadius(radius);
    },
  };
}

/** The cloth: the tier's colour with the target number on it. */
function clothTexture(look: FlagLook): THREE.CanvasTexture {
  const c = document.createElement(`canvas`);
  c.width = 192;
  c.height = 128;
  const g = c.getContext(`2d`)!;
  g.fillStyle = look.cloth;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = look.ink;
  g.lineWidth = 6;
  g.strokeRect(3, 3, c.width - 6, c.height - 6);
  g.fillStyle = look.ink;
  g.font = `bold 104px Georgia, serif`;
  g.textAlign = `center`;
  g.textBaseline = `middle`;
  g.fillText(String(look.target), c.width / 2, c.height / 2 + 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The prize over the cup: a small icon (coin, grit, draft card) and its words, on a tag. */
function prizeSprite(look: FlagLook): THREE.Sprite {
  const c = document.createElement(`canvas`);
  c.width = 320;
  c.height = 96;
  const g = c.getContext(`2d`)!;
  g.fillStyle = `rgba(20,24,20,0.78)`;
  g.beginPath();
  g.roundRect(4, 8, c.width - 8, c.height - 16, 30);
  g.fill();
  g.strokeStyle = look.cloth;
  g.lineWidth = 5;
  g.stroke();
  // the icon
  const cx = 50,
    cy = c.height / 2;
  if (look.prizeKind === `coins`) {
    g.fillStyle = `#e7b427`;
    g.beginPath();
    g.arc(cx, cy, 24, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = `#8a6410`;
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = `#8a6410`;
    g.font = `bold 28px Georgia, serif`;
    g.textAlign = `center`;
    g.textBaseline = `middle`;
    g.fillText(`c`, cx, cy + 1);
  } else if (look.prizeKind === `grit`) {
    g.fillStyle = `#e05a3a`;
    g.beginPath();
    g.moveTo(cx, cy - 26);
    g.lineTo(cx + 22, cy + 20);
    g.lineTo(cx - 22, cy + 20);
    g.closePath();
    g.fill();
  } else {
    g.fillStyle = `#f4f1e8`;
    g.strokeStyle = look.cloth;
    g.lineWidth = 4;
    for (const [dx, r] of [[-8, -0.2], [6, 0.15]] as const) {
      g.save();
      g.translate(cx + dx, cy);
      g.rotate(r);
      g.fillRect(-14, -22, 28, 44);
      g.strokeRect(-14, -22, 28, 44);
      g.restore();
    }
  }
  g.fillStyle = `#fff`;
  g.font = `bold 38px system-ui, sans-serif`;
  g.textAlign = `left`;
  g.textBaseline = `middle`;
  g.fillText(look.prize, 88, cy + 2, c.width - 100);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  sp.scale.set(1.5, 0.45, 1);
  sp.position.y = 2.95;
  sp.renderOrder = 10;
  return sp;
}

export function createFlag(course: Course, look?: FlagLook): Flag {
  const pin = look?.pin ?? course.hole.pin,
    y = course.heightAt(pin.x, pin.z),
    group = new THREE.Group();
  group.position.set(pin.x, y, pin.z);
  // the cup: a unit hole and a pale rim round it, scaled to the cup radius (true size, not
  // grown with distance like the flag); the stick stands in its middle
  // (the Sculta cup and flagstick, src/render/models.ts, or with models off the code-built ones)
  const cup = new THREE.Group(),
    cupGeo = modelGeometry(`cup_rim`);
  if (cupGeo) cup.add(new THREE.Mesh(cupGeo, modelMaterial({ roughness: 0.7 })));
  else {
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: `#111` })),
      rim = new THREE.Mesh(new THREE.RingGeometry(1, 1.14, 32), new THREE.MeshBasicMaterial({ color: `#e9efe0` }));
    hole.rotation.x = rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.001;
    cup.add(hole, rim);
  }
  cup.position.y = 0.012;
  group.add(cup);
  let cupRadius = 0.054;
  const stickGeo = modelGeometry(`flagstick`),
    stick = stickGeo ? new THREE.Mesh(stickGeo, modelMaterial({ roughness: 0.6 })) : new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.3, 6), new THREE.MeshLambertMaterial({ color: `#f4f4f4` }));
  // the model's origin is its foot, the code-built stick's its middle
  stick.position.y = stickGeo ? 0 : 1.15;
  stick.castShadow = true;
  group.add(stick);
  const clothGeo = new THREE.PlaneGeometry(0.6, 0.4, 8, 3).translate(0.3, 0, 0),
    wave = { uTime: { value: 0 }, uSpeed: { value: 0 } },
    // (Medium Golf's cloth unlit, so its tier colour and number read in any light)
    clothMat = look ? new THREE.MeshBasicMaterial({ map: clothTexture(look), side: 2 }) : new THREE.MeshLambertMaterial({ color: `#e63b2e`, side: 2 });
  clothMat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, wave);
    shader.vertexShader = shader.vertexShader
      .replace(`#include <common>`, `#include <common>
uniform float uTime, uSpeed;`)
      .replace(
        `#include <begin_vertex>`,
        `vec3 transformed = vec3(position);
        // flutter: a wave travelling out along the cloth, growing towards the free edge
        transformed.z = sin(position.x * 9.0 - uTime * (4.0 + uSpeed)) * (0.04 + uSpeed * 0.008) * (position.x / 0.6);`,
      );
  };
  const cloth = new THREE.Mesh(clothGeo, clothMat),
    pivot = new THREE.Group();
  pivot.position.y = 2.1;
  pivot.add(cloth);
  group.add(pivot);
  // Medium Golf: a taller stick and a bigger cloth (its number reads from the tee), the prize
  // over the flag, and the flag grown sooner with distance
  const far = look ? 28 : 45;
  if (look) {
    stick.scale.y = 1.4;
    stick.position.y = 1.61;
    cloth.scale.set(1.8, 1.8, 1);
    pivot.position.y = 2.85;
    const tag = prizeSprite(look);
    tag.scale.set(2.8, 0.84, 1);
    tag.position.y = 3.85;
    group.add(tag);
  }
  return {
    group,
    update(t, wind, cameraPos) {
      const speed = Math.hypot(wind.x, wind.z);
      pivot.rotation.y = speed > 0.1 ? Math.atan2(-wind.z, wind.x) : 0;
      wave.uTime.value = t;
      wave.uSpeed.value = speed;
      const d = cameraPos.distanceTo(group.position);
      group.scale.setScalar(Math.max(1, d / far));
      cup.scale.setScalar(cupRadius / group.scale.x);
    },
    setCupRadius(radius) {
      cupRadius = radius;
      cup.scale.setScalar(cupRadius / group.scale.x);
    },
  };
}
