// Screenshots of Medium Golf's island holes (check-only), into production/qa/evidence/island/:
// each hole from the tee and from the air (all of them, or the numbers given). npm run
// build:single first.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const OUT = 'production/qa/evidence/island';
mkdirSync(OUT, { recursive: true });
const exe = (() => {
  try {
    return execFileSync('bash', ['.claude/scripts/page-shot.sh', '--which'], { encoding: 'utf8' }).trim() || undefined;
  } catch {
    return undefined;
  }
})();
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'] });
const only = process.argv.slice(2).map(Number);
const holes = only.length ? only : readdirSync('data/holes/medium').filter(f => /^hole\d+\.json$/.test(f)).map(f => Number(f.match(/\d+/)[0])).sort((a, c) => a - c);
for (const n of holes) {
  const hole = JSON.parse(readFileSync(`data/holes/medium/hole${n}.json`, 'utf8')),
    b = hole.bounds,
    cx = (hole.tee.x + hole.pin.x) / 2,
    cz = (hole.tee.z + hole.pin.z) / 2,
    span = Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(pathToFileURL(resolve('dist-single/index.html')).href + `?manual=1&mode=medium&hole=${n}&grass=off`);
  await page.waitForFunction(() => typeof window.game?.step === 'function' && document.body.dataset.ready === '1', null, { timeout: 120000 });
  await page.waitForFunction(() => document.body.dataset.golfer && document.body.dataset.golfer !== 'loading', null, { timeout: 120000 });
  await page.evaluate(() => window.game.press('Enter'));
  await page.evaluate(() => window.game.step(240, true));
  await page.screenshot({ path: `${OUT}/hole${n}-tee.png` });
  await page.evaluate(s => (document.body.dataset.shotcam = s), `g,${cx + span * 0.25},${span * 0.75},${cz + span * 0.75},${cx},0,${cz}`);
  await page.evaluate(() => window.game.step(1, true));
  await page.screenshot({ path: `${OUT}/hole${n}-air.png` });
  console.log(`hole ${n}`, errors.length ? errors : 'ok');
  await page.close();
}
await browser.close();
