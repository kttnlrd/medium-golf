// The Sculta models in the game's light, for close-ups and a contact sheet (check-only; the
// game never loads this page). Served by Vite from the repo (tools/sculta/shots.mjs):
//   ?model=<name>[&yaw=<deg>][&pitch=<deg>]  one model on a patch of turf, three-quarter view
//   ?sheet=1[&cols=<n>]                     every model in a grid, each framed to fit
// The models load through the game's own loader (src/render/models.ts), so they are drawn as
// the game draws them: vertex colours, flat-shaded, the same tone mapping and exposure.
import * as THREE from 'three';
import { CONFIG } from '../../../src/config';
import { loadModels, modelGeometry, modelInfo, modelMaterial } from '../../../src/render/models';
import MANIFEST from '../../../assets/models/manifest.json';

const R = CONFIG.render;
const q = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = R.exposure;
renderer.shadowMap.enabled = true;
renderer.setScissorTest(true);
document.body.appendChild(renderer.domElement);

/** One model on a turf disc with the game's hemisphere light and sun. */
function stage(name: string): { scene: THREE.Scene; size: THREE.Vector3; centre: THREE.Vector3 } {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(R.fogColor);
  scene.add(new THREE.HemisphereLight(`#dff2ff`, `#4b6b3a`, R.hemiIntensity));
  const sun = new THREE.DirectionalLight(`#fff4e0`, R.sunIntensity);
  const geo = modelGeometry(name)!;
  geo.computeBoundingBox();
  // a model that hangs below its origin (a club from its grip) or sinks into the ground (the
  // cup) stands on the turf here
  const low = geo.boundingBox!.min.y;
  if (low < -0.02 && (name.startsWith(`club_`) || name === `cup_rim`)) {
    geo.translate(0, -low, 0);
    geo.computeBoundingBox();
  }
  const box = geo.boundingBox!,
    size = box.getSize(new THREE.Vector3()),
    centre = box.getCenter(new THREE.Vector3()),
    r = Math.max(size.x, size.z, size.y) * 0.9 + 0.05;
  const mesh = new THREE.Mesh(geo, modelMaterial());
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  const turf = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: `#5c8f3c`, roughness: 1 }));
  turf.receiveShadow = true;
  scene.add(turf);
  const el = (R.sunElevationDeg * Math.PI) / 180,
    az = (R.sunAzimuthDeg * Math.PI) / 180;
  sun.position.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(r * 4).add(centre);
  sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -r * 1.5;
  sc.right = sc.top = r * 1.5;
  sc.far = r * 10;
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);
  return { scene, size, centre };
}

/** A camera framing the model from the front-right, a little above. */
function frame(size: THREE.Vector3, centre: THREE.Vector3, aspect: number, yawDeg: number, pitchDeg: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(30, aspect, 0.01, 500),
    radius = size.length() / 2,
    d = (radius / Math.sin(((30 / 2) * Math.PI) / 180)) * (aspect < 1 ? 1.25 / aspect : 1.08),
    yaw = (yawDeg * Math.PI) / 180,
    pitch = (pitchDeg * Math.PI) / 180;
  // the models face +X: the camera ahead and to their right (+Z)
  cam.position.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)).multiplyScalar(d).add(centre);
  cam.lookAt(centre);
  return cam;
}

await loadModels();
const label = document.getElementById(`label`)!;
const W = innerWidth,
  H = innerHeight;
if (q.get(`sheet`)) {
  const names = Object.keys(MANIFEST.models).filter(n => n !== `golfer`),
    cols = Number(q.get(`cols`)) || 6,
    rows = Math.ceil(names.length / cols),
    tw = Math.floor(W / cols),
    th = Math.floor(H / rows);
  label.remove();
  const ctx = document.createElement(`div`);
  names.forEach((name, i) => {
    const { scene, size, centre } = stage(name),
      x = (i % cols) * tw,
      y = H - (Math.floor(i / cols) + 1) * th;
    renderer.setViewport(x, y, tw, th);
    renderer.setScissor(x, y, tw, th);
    renderer.render(scene, frame(size, centre, tw / th, 40, 22));
    const t = document.createElement(`div`);
    Object.assign(t.style, { position: `fixed`, left: `${x + 6}px`, top: `${H - y - th + 4}px`, font: `600 12px system-ui, sans-serif`, color: `#1d2b22` });
    t.textContent = `${name} (${modelInfo(name)?.tris} tris)`;
    ctx.appendChild(t);
  });
  document.body.appendChild(ctx);
} else {
  const name = q.get(`model`) ?? `rock_a`,
    { scene, size, centre } = stage(name);
  renderer.setViewport(0, 0, W, H);
  renderer.setScissor(0, 0, W, H);
  renderer.render(scene, frame(size, centre, W / H, Number(q.get(`yaw`) ?? 40), Number(q.get(`pitch`) ?? 20)));
  const m = modelInfo(name);
  label.textContent = `${name}: ${m?.tris} triangles, ${m?.size.map(v => v.toFixed(2)).join(` x `)} m`;
}
(window as unknown as { done: boolean }).done = true;
