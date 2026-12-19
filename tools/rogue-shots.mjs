// Screenshots of Medium Golf's run (check-only), into production/qa/evidence/rogue/: hole 1
// at address (the strip, the targets), and the card's pick of three. npm run build:single first.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const OUT = 'production/qa/evidence/rogue';
mkdirSync(OUT, { recursive: true });
const exe = (() => {
  try {
    return execFileSync('bash', ['.claude/scripts/page-shot.sh', '--which'], { encoding: 'utf8' }).trim() || undefined;
  } catch {
    return undefined;
  }
})();
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'] });
async function open(query) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.log('error', e.message));
  await page.goto(pathToFileURL(resolve('dist-single/index.html')).href + `?manual=1&grass=off&${query}`);
  await page.waitForFunction(() => typeof window.game?.step === 'function' && document.body.dataset.ready === '1', null, { timeout: 120000 });
  await page.waitForFunction(() => document.body.dataset.golfer && document.body.dataset.golfer !== 'loading', null, { timeout: 120000 });
  await page.evaluate(() => window.game.press('Enter'));
  return page;
}
const until = (page, states) =>
  page.evaluate(ss => {
    for (let i = 0; i < 4000 && !ss.includes(window.game.state().state); i++) window.game.step(1, false);
    window.game.step(1, true);
  }, states);
{
  const page = await open('mode=medium');
  await until(page, ['flyover']);
  await page.evaluate(() => window.game.press('Space'));
  await until(page, ['address']);
  await page.screenshot({ path: `${OUT}/hole1-address.png` });
  const t = (await page.evaluate(() => window.game.state().rogue.targets))[0];
  await page.evaluate(s => (document.body.dataset.shotcam = s), `g,${t.x + 6},${t.y + 2},${t.z + 9},${t.x},${t.y - 0.5},${t.z}`);
  await page.evaluate(() => window.game.step(1, true));
  await page.screenshot({ path: `${OUT}/target.png` });
  await page.close();
}
{
  const page = await open('mode=medium&flag=home&putt=0.6');
  await until(page, ['flyover']);
  await page.evaluate(() => window.game.press('Space'));
  await until(page, ['address']);
  await page.evaluate(() => window.game.hold('Space', 14));
  await until(page, ['card', 'finished']);
  await page.screenshot({ path: `${OUT}/card-pick.png` });
  await page.close();
}
await browser.close();
