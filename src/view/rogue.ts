// Medium Golf's roguelike run on screen (game/rogue.ts): the targets in the world (a bullseye
// on a post, facing the camera, gone once hit), the run's strip (score to par, hole, lap, the
// power-ups in play, the club in hand's wear), and on the scorecard the pick of three
// power-ups or the lost run's line. Nothing shows outside a Medium Golf round.
import * as THREE from 'three';
import './rogue.css';
import { POWER_BY_ID, durabilityOf, toPar, toParText, type Target } from '../game/rogue';
import type { Session } from '../game/session';
import { cartoonFill } from '../render/models';

const SHOWN = new Set([`flyover`, `address`, `swing`, `downswing`, `flight`, `rolling`, `settle`, `walk`]);

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export function bindRogue(session: Session, scene: THREE.Scene): { update(camera: THREE.Camera): void } {
  // ---- the targets ----
  const disc = (r: number, z: number, color: string) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), cartoonFill(new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide })));
      m.position.z = z;
      return m;
    },
    postMat = cartoonFill(new THREE.MeshStandardMaterial({ color: `#fff3d6`, roughness: 0.7 })),
    group = new THREE.Group();
  let shown: readonly Target[] | null = null,
    heads: THREE.Group[] = [];
  function clear(): void {
    for (const o of [...group.children]) {
      group.remove(o);
      o.traverse(c => {
        const m = c as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        if (m.material !== postMat) (m.material as THREE.Material).dispose();
      });
    }
    heads = [];
  }
  function build(targets: readonly Target[]): void {
    clear();
    for (const t of targets) {
      const head = new THREE.Group(),
        ground = t.y - session.course.heightAt(t.x, t.z),
        post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, ground, 6), postMat);
      head.add(disc(t.r, 0, `#ff2a38`), disc(t.r * 0.68, 0.01, `#fff8e6`), disc(t.r * 0.38, 0.02, `#ff2a38`), disc(t.r * 0.12, 0.03, `#ffd91f`));
      head.position.set(t.x, t.y, t.z);
      post.position.set(t.x, t.y - ground / 2 - t.r * 0.5, t.z);
      post.castShadow = true;
      group.add(head, post);
      heads.push(head);
    }
    if (targets.length && !group.parent) scene.add(group);
    if (!targets.length && group.parent) scene.remove(group);
  }

  // ---- the strip ----
  const hud = document.getElementById(`hud`)!,
    strip = el(`div`, `paper hidden`);
  strip.id = `rogue-strip`;
  const score = el(`b`, `rg-score`),
    where = el(`span`, `rg-where unit`),
    powers = el(`span`, `rg-powers`),
    wear = el(`span`, `rg-wear`),
    wearBar = el(`i`);
  wear.append(el(`span`, `rg-wear-name unit`), el(`span`, `rg-bar`));
  wear.lastElementChild!.append(wearBar);
  strip.append(score, where, powers, wear);
  hud.append(strip);
  let stripKey = ``;

  // ---- the card ----
  function card(): void {
    const r = session.rogue,
      sheet = document.querySelector(`#scorecard .sheet`);
    let box = document.getElementById(`sc-rogue`);
    if (!r || !sheet || !session.flow.is(`card`, `finished`)) {
      box?.remove();
      return;
    }
    if (!box) {
      box = el(`div`);
      box.id = `sc-rogue`;
      sheet.insertBefore(box, sheet.querySelector(`.sc-buttons`));
    }
    box.replaceChildren();
    const last = r.last,
      line = last ? `This hole: ${last.strokes}${last.net !== last.strokes ? ` − ${last.strokes - last.net} = ${last.net}` : ``} (par ${last.par}). ` : ``;
    box.append(el(`div`, `rg-run ${r.status === `over` ? `over` : ``}`, `${line}Run: ${toParText(toPar(r))} after ${r.holes} ${r.holes === 1 ? `hole` : `holes`}.`));
    if (r.status === `over`) {
      box.append(el(`div`, `rg-over cap`, `Over par: the run is over`), el(`div`, `unit`, `You played ${r.holes} ${r.holes === 1 ? `hole` : `holes`}. Stay at par or better to keep going.`));
      return;
    }
    if (!r.offers) return;
    box.append(el(`div`, `cap`, `Pick a power-up`));
    const row = el(`div`, `rg-offers`);
    r.offers.forEach((id, i) => {
      const p = POWER_BY_ID[id],
        b = el(`button`, `rg-offer`);
      b.dataset.power = id;
      b.append(el(`b`, ``, p.name), el(`span`, ``, p.text));
      b.addEventListener(`click`, e => {
        e.stopPropagation();
        session.roguePick(i);
      });
      row.append(b);
    });
    box.append(row);
  }
  session.flow.on(() => card());
  session.on(e => {
    if (e.type === `rogue`) card();
  });

  return {
    update(camera) {
      const r = session.rogue;
      if (session.targets !== shown) {
        shown = session.targets;
        build(shown);
      }
      heads.forEach((h, i) => {
        h.visible = !r?.hit.includes(i);
        if (h.visible) h.lookAt(camera.position.x, h.position.y, camera.position.z);
      });
      const on = !!r && SHOWN.has(session.state) && !!session.ball;
      strip.classList.toggle(`hidden`, !on);
      if (!on || !r) return;
      const id = session.clubs[session.clubIndex]?.id ?? ``,
        d = Math.round(durabilityOf(r, id)),
        putter = id === `putter`,
        key = [r.strokes, r.par, r.holes, r.lap, r.credit, r.active.join(), id, d].join(`|`);
      if (key === stripKey) return;
      stripKey = key;
      score.textContent = toParText(toPar(r));
      where.textContent = `Hole ${r.holes + 1}${r.lap ? ` · lap ${r.lap + 1}` : ``}${r.credit ? ` · ${r.credit} off this hole` : ``}`;
      powers.replaceChildren(...r.active.map(p => el(`span`, `rg-chip`, POWER_BY_ID[p].name)));
      wear.classList.toggle(`hidden`, putter);
      (wear.firstElementChild as HTMLElement).textContent = `${session.club.name} ${d}%`;
      wearBar.style.width = `${d}%`;
      wear.dataset.state = d <= 25 ? `bad` : d <= 55 ? `worn` : `ok`;
    },
  };
}
