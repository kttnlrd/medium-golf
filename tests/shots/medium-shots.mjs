// Screenshots for the M0 evidence (Medium Golf's fun test): the title, each hole from the tee
// and in its flyover, the flags close up (target on the cloth, prize over the cup), the HUD's
// caddie card while the target flag is cycled, the punch and flop previews against the full
// swing, and the prize toast. A manual, seeded run (?manual=1&seed=1) stepped through
// window.game, at deviceScaleFactor 1.
// node tests/shots/medium-shots.mjs [out dir] [which]   (npm run build:single first)
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [outDir = 'production/qa/evidence/m0', which = 'all'] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const exe = (() => {
  try {
    return execFileSync('bash', ['.claude/scripts/page-shot.sh', '--which'], { encoding: 'utf8' }).trim() || undefined;
  } catch {
    return undefined;
  }
})();
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'] });
const errorsAll = [];
async function open(query) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => errorsAll.push(`${query}: ${e.message}`));
  page.on('console', m => m.type() === 'error' && errorsAll.push(`${query}: ${m.text()}`));
  await page.goto(pathToFileURL(resolve('dist-single/index.html')).href + `?manual=1&seed=1&mode=medium&${query}`);
  await page.waitForFunction(() => typeof window.game?.step === 'function' && document.body.dataset.ready === '1', null, { timeout: 120000 });
  return page;
}
const st = page => page.evaluate(() => window.game.state());
const step = (page, n) => page.evaluate(k => window.game.step(k, true), n);
const press = (page, code) => page.evaluate(c => window.game.press(c), code);
async function until(page, states, max = 4000) {
  return page.evaluate(
    ([want, limit]) => {
      const g = window.game;
      let n = 0;
      while (!want.includes(g.state().state) && n < limit) (g.step(1, false), n++);
      g.step(0);
      return g.state().state;
    },
    [states, max],
  );
}
const shot = (page, name) => page.screenshot({ path: `${outDir}/${name}.png` });
const want = w => which === 'all' || which === w;

if (want('title')) {
  const page = await open('');
  await step(page, 30);
  await shot(page, 'title');
  await page.close();
}
for (const h of [1, 2, 3]) {
  if (!want('holes') && !want(`hole${h}`)) continue;
  const page = await open(`hole=${h}`);
  await press(page, 'Enter');
  await until(page, ['flyover']);
  const s = await st(page);
  await step(page, 70);
  await shot(page, `hole${h}-flyover-a`);
  await step(page, 110);
  await shot(page, `hole${h}-flyover-b`);
  await press(page, 'Space');
  await until(page, ['address']);
  await step(page, 90);
  await shot(page, `hole${h}-tee`);
  console.log(`hole ${h}`, JSON.stringify(s.medium?.flags));
  await page.close();
}
if (want('flags')) {
  // close up: on each bonus green a few metres from its flag, and Home's
  for (const [h, f] of [[1, 'blue'], [1, 'gold'], [2, 'gold'], [3, 'blue'], [1, 'home']]) {
    const page = await open(`hole=${h}&flag=${f}&putt=5`);
    await press(page, 'Enter');
    await until(page, ['flyover']);
    await press(page, 'Space');
    await until(page, ['address']);
    await step(page, 120);
    await shot(page, `flag-h${h}-${f}`);
    await page.close();
  }
}
if (want('hud')) {
  const page = await open('hole=1');
  await press(page, 'Enter');
  await until(page, ['flyover']);
  await press(page, 'Space');
  await until(page, ['address']);
  await step(page, 90);
  await shot(page, 'hud-target-home');
  await press(page, 'KeyG');
  await step(page, 60);
  await shot(page, 'hud-target-blue');
  await press(page, 'KeyG');
  await step(page, 60);
  await shot(page, 'hud-target-gold');
  console.log('target', (await st(page)).medium.target);
  // the shapes: the same club, full, punch, flop (the preview's landing moves)
  await press(page, 'KeyG');
  await step(page, 30);
  for (const sh of ['full', 'punch', 'flop']) {
    await step(page, 60);
    const s = await st(page);
    await shot(page, `shape-${s.medium.shape}`);
    console.log('shape', s.medium.shape, s.medium.clubKey, s.carry);
    await press(page, 'KeyF');
  }
  await page.close();
}
if (want('traj')) {
  // punch and flop flown: the ball mid-flight, same club and power
  for (const sh of ['punch', 'flop', 'full']) {
    const page = await open('hole=1');
    await press(page, 'Enter');
    await until(page, ['flyover']);
    await press(page, 'Space');
    await until(page, ['address']);
    if (sh !== 'full') await press(page, 'KeyF');
    if (sh === 'flop') await press(page, 'KeyF');
    await page.evaluate(() => window.game.hold('Space', true));
    await page.evaluate(() => {
      const g = window.game;
      for (let n = 0; n < 600 && g.state().meter.power < 0.85; n++) g.step(1, false);
    });
    await page.evaluate(() => window.game.hold('Space', false));
    await page.evaluate(() => {
      const g = window.game;
      for (let n = 0; n < 600 && g.state().meter.phase === 'accuracy' && g.state().meter.marker > 0.02; n++) g.step(1, false);
      g.press('Space');
    });
    await until(page, ['flight']);
    await step(page, 100);
    await shot(page, `traj-${sh}`);
    await until(page, ['walk', 'address', 'holed', 'card'], 3000);
    const s = await st(page);
    console.log('traj', sh, s.ball?.x, s.ball?.z, s.ball?.lie);
    await page.close();
  }
}
if (want('toast')) {
  const page = await open('hole=1&flag=blue&putt=0.6');
  await press(page, 'Enter');
  await until(page, ['flyover']);
  await press(page, 'Space');
  await until(page, ['address']);
  await page.evaluate(() => window.game.hold('Space', 14));
  await until(page, ['holed', 'card', 'address', 'walk']);
  await step(page, 20);
  await shot(page, 'prize-toast');
  const s = await st(page);
  console.log('toast', JSON.stringify(s.medium.lastFlag), s.medium.prizes);
  await until(page, ['card']);
  await step(page, 10);
  await shot(page, 'scorecard');
  await page.close();
}
console.log('errors', errorsAll);
await browser.close();
