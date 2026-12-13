// Screenshots of the Sculta models (check-only), into production/qa/evidence/sculta/:
//   node tools/sculta/shots.mjs models   each model close up (models/<name>.png) and a contact
//                                        sheet (sheet.png): a Vite server on the repo serves
//                                        tools/sculta/viewer/
//   node tools/sculta/shots.mjs game     the game (dist-single/index.html; npm run build:single
//                                        first): hole 1 from the tee, the props close up in the
//                                        course (<body data-shotcam>), the Arcade hazard and enemy
//                                        holes, the golfer (<body data-golfercam>)
//   node tools/sculta/shots.mjs all
// Chrome via .claude/scripts/page-shot.sh --which, software WebGL, deviceScaleFactor 1.
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const which = process.argv[2] ?? 'all';
const only = process.argv[3] ? new Set(process.argv[3].split(',')) : null;
const OUT = 'production/qa/evidence/sculta';
mkdirSync(`${OUT}/models`, { recursive: true });
mkdirSync(`${OUT}/game`, { recursive: true });
const exe = (() => {
  try {
    return execFileSync('bash', ['.claude/scripts/page-shot.sh', '--which'], { encoding: 'utf8' }).trim() || undefined;
  } catch {
    return undefined;
  }
})();
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'] });
const problems = [];

async function modelShots() {
  const server = await createServer({ root: resolve('.'), server: { port: 5198, strictPort: false, fs: { strict: false } }, logLevel: 'error', optimizeDeps: { entries: [] } });
  await server.listen();
  const base = `http://localhost:${server.config.server.port}/tools/sculta/viewer/index.html`;
  const manifest = JSON.parse(readFileSync('assets/models/manifest.json', 'utf8'));
  const views = { club_driver: [70, 15], club_iron: [70, 15], club_wedge: [70, 15], club_putter: [70, 15], golf_ball: [40, 30], cup_rim: [40, 45] };
  const page = await browser.newPage({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => problems.push(`viewer: ${e.message}`));
  for (const name of Object.keys(manifest.models)) {
    if (name === 'golfer' || (only && !only.has(name))) continue;
    const [yaw, pitch] = views[name] ?? [40, 18];
    await page.goto(`${base}?model=${name}&yaw=${yaw}&pitch=${pitch}`);
    await page.waitForFunction(() => window.done === true, null, { timeout: 120000 });
    await page.screenshot({ path: `${OUT}/models/${name}.png` });
    console.log(`  models/${name}.png`);
  }
  await page.close();
  if (!only) {
    const sheet = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1 });
    sheet.on('pageerror', e => problems.push(`sheet: ${e.message}`));
    await sheet.goto(`${base}?sheet=1&cols=6`);
    await sheet.waitForFunction(() => window.done === true, null, { timeout: 180000 });
    await sheet.screenshot({ path: `${OUT}/sheet.png` });
    console.log('  sheet.png');
    await sheet.close();
  }
  await server.close();
}

async function open(query, enter = false) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => (m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message/.test(m.text()) && errors.push(m.text()));
  await page.goto(pathToFileURL(resolve('dist-single/index.html')).href + `?manual=1&${query}`);
  await page.waitForFunction(() => typeof window.game?.step === 'function' && document.body.dataset.ready === '1', null, { timeout: 120000 });
  await page.waitForFunction(() => document.body.dataset.golfer && document.body.dataset.golfer !== 'loading', null, { timeout: 120000 });
  const info = await page.evaluate(() => ({ golfer: document.body.dataset.golfer, models: document.body.dataset.models }));
  console.log(`  opened ${query}: golfer ${info.golfer}, models ${info.models}`);
  if (info.models !== 'sculta') problems.push(`${query}: models ${info.models}`);
  if (enter) await page.evaluate(() => window.game.press('Enter'));
  else
    await page.evaluate(() => {
      window.game.click('diff-casual');
      window.game.click('text=Tee off');
    });
  return { page, errors };
}
const step = (page, n = 1) => page.evaluate(k => window.game.step(k, true), n);
async function until(page, pred, n = 3000) {
  return page.evaluate(
    ([src, max]) => {
      const f = new Function('s', `return ${src}`);
      for (let i = 0; i < max; i++) {
        if (f(window.game.state())) return i;
        window.game.step(1, false);
      }
      return -1;
    },
    [pred, n],
  );
}
async function shot(page, name, { golfercam = '', shotcam = '' } = {}) {
  await page.evaluate(
    ([g, s]) => {
      if (g) document.body.dataset.golfercam = g;
      else delete document.body.dataset.golfercam;
      if (s) document.body.dataset.shotcam = s;
      else delete document.body.dataset.shotcam;
    },
    [golfercam, shotcam],
  );
  await step(page, 1);
  await page.screenshot({ path: `${OUT}/game/${name}.png` });
  console.log(`  game/${name}.png`);
}

async function gameShots() {
  // ---- hole 1: from the tee, the flyover's view, the woods ----
  {
    const { page, errors } = await open('seed=1&grass=off');
    await until(page, `s.state === 'flyover'`, 900);
    await step(page, 60);
    await shot(page, 'hole1-flyover');
    await page.evaluate(() => window.game.press('Space'));
    await until(page, `s.state === 'address'`, 900);
    await step(page, 300);
    await shot(page, 'hole1-tee');
    await shot(page, 'golfer-address-face', { golfercam: 'face' });
    await shot(page, 'golfer-address-close', { golfercam: 'close' });
    await shot(page, 'golfer-address-far', { golfercam: 'far' });
    // the swing: the top, impact and the finish, from down the line
    await page.evaluate(() => window.game.hold('Space', true));
    await until(page, `s.meter.phase === 'power' && s.meter.power >= 0.85`, 900);
    await shot(page, 'golfer-top-dtl', { golfercam: 'dtl' });
    await page.evaluate(() => window.game.hold('Space', false));
    await until(page, `s.meter.phase !== 'power'`, 60);
    await until(page, `s.meter.marker >= -0.01 || s.meter.phase !== 'accuracy'`, 900);
    await page.evaluate(() => window.game.press('Space'));
    await until(page, `s.state === 'flight'`, 600);
    await step(page, 20);
    await shot(page, 'golfer-finish-face', { golfercam: 'face' });
    await shot(page, 'golfer-finish-side', { golfercam: 'side' });
    await until(page, `s.state === 'walk'`, 3000);
    await step(page, 50);
    await shot(page, 'golfer-walk-far', { golfercam: 'far' });
    if (errors.length) problems.push(`hole 1: ${errors.join(' | ')}`);
    await page.close();
  }
  // ---- hole 1's props close up (data/holes/hole1.json: the tee at 0,0, the pin at 6,-167) ----
  {
    const { page, errors } = await open('seed=1&grass=off');
    await until(page, `s.state === 'flyover'`, 900);
    await page.evaluate(() => window.game.press('Space'));
    await until(page, `s.state === 'address'`, 900);
    await step(page, 120);
    for (const [name, cam] of [
      ['tee-markers', 'g,4.5,1.3,-4.2,0,0.25,-0.7'],
      ['rocks-outcrop', 'g,-10.5,2.2,-31.5,-17,0.9,-38'],
      ['rocks-boulders', 'g,9.5,1.6,-37.5,15,0.6,-44'],
      ['oak', 'g,12,3,-160,33,6,-184'],
      ['flag', 'g,9.5,1.3,-162.5,6,0.9,-167'],
      ['cup', 'g,6.35,0.28,-166.55,6,0,-167'],
      ['woods', 'g,-28,3,-70,-45,3,-95'],
    ])
      await shot(page, `course-${name}`, { shotcam: cam });
    if (errors.length) problems.push(`props: ${errors.join(' | ')}`);
    await page.close();
  }
  // ---- the Arcade hazard holes (data/arcade-test/): each hazard close up ----
  const arcade = async (hole, query = '') => {
    const { page, errors } = await open(`mode=arcade&hole=${hole}&seed=5&grass=off${query}`, true);
    await until(page, `s.state === 'flyover'`, 900);
    await page.evaluate(() => window.game.press('Space'));
    await until(page, `s.state === 'address'`, 900);
    await step(page, 120);
    return { page, errors };
  };
  {
    const { page, errors } = await arcade('test1');
    await step(page, 200);
    for (const [name, cam] of [
      ['barrels', 'g,6.5,1.6,-40.5,0,0.5,-46'],
      ['trampoline', 'g,-1.5,2.2,-65.5,-6,0.3,-70'],
      ['carts', 'g,11,3.5,-79,0,1,-88'],
      ['sprinkler', 'g,-8.2,1.0,-100.2,-10,0.3,-102'],
    ])
      await shot(page, `hazard-${name}`, { shotcam: cam });
    if (errors.length) problems.push(`test1: ${errors.join(' | ')}`);
    await page.close();
  }
  {
    const { page, errors } = await arcade('test4');
    await step(page, 60);
    const bodies = await page.evaluate(() => window.game.state().entities.flatMap(e => e.bodies ?? []).map(b => ({ kind: b.kind, x: b.x, y: b.y ?? 0, z: b.z })));
    const seen = new Set();
    for (const b of bodies) {
      if (seen.has(b.kind)) continue;
      seen.add(b.kind);
      const d = b.kind === 'groundskeeper' || b.kind === 'keeper' ? 5 : 2.6,
        h = b.kind === 'groundskeeper' || b.kind === 'keeper' ? 2.2 : 1.2,
        y = b.kind === 'plover' ? b.y : 0; // the plover circles in the air
      await shot(page, `enemy-${b.kind}`, { shotcam: `g,${b.x + d * 0.8},${y + h},${b.z + d * 0.6},${b.x},${y + h * 0.35},${b.z}` });
    }
    console.log('  bodies', JSON.stringify(bodies));
    await shot(page, 'arcade-test4-tee');
    if (errors.length) problems.push(`test4: ${errors.join(' | ')}`);
    await page.close();
  }
}

if (which === 'models' || which === 'all') await modelShots();
if (which === 'game' || which === 'all') await gameShots();
await browser.close();
if (problems.length) {
  console.error(`problems:\n${problems.join('\n')}`);
  process.exitCode = 1;
}
