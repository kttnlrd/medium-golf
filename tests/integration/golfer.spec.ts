// The model golfers: the stylised Sculta golfer (the default, docs/sculta-models.md) and the
// realistic one (?golfer=realistic, docs/golfer-art.md) load in the single-file build with no
// errors, the downswing reaches the clip's impact on the step the ball is struck, the walk
// plays the walk clip (both play the same motion capture); ?golfer=simple keeps the golfer built
// in code. And the Sculta models load, or stay off with ?models=procedural.
import { expect, test } from '@playwright/test';
import { openManual, state, step } from './helpers/hook';
import { readFileSync } from 'node:fs';

const META = JSON.parse(readFileSync(new URL('../../assets/golfer/golfer.json', import.meta.url), 'utf8')) as { clips: { swing: { markers: { impact: number } } } };

for (const kind of ['sculta', 'realistic'] as const)
test(`the ${kind} golfer loads, strikes the ball at the clip impact, and walks @hook`, async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openManual(page, kind === 'sculta' ? '' : 'golfer=realistic');
  await expect(page.locator('body')).toHaveAttribute('data-golfer', kind, { timeout: 60_000 });
  await page.evaluate(() => {
    document.body.dataset.golfercam = 'dtl';
    window.game!.click('diff-casual');
    window.game!.click('text=Tee off');
  });
  const run = await page.evaluate(() => {
    const g = window.game!,
      S = () => g.state() as { state: string; meter: { phase: string; power: number; marker: number } },
      clip = () => document.body.dataset.golferClip ?? '';
    for (let i = 0; i < 900 && S().state !== 'flyover'; i++) g.step(1, false);
    g.press('Space');
    for (let i = 0; i < 900 && S().state !== 'address'; i++) g.step(1, false);
    g.step(30, false);
    const placing = clip();
    g.step(240, false);
    const address = clip();
    g.hold('Space', true);
    for (let i = 0; i < 900 && !(S().meter.phase === 'power' && S().meter.power >= 0.8); i++) g.step(1, false);
    const top = clip();
    g.hold('Space', false);
    let strike = '';
    for (let i = 0; i < 900 && S().state !== 'flight'; i++) {
      if (S().meter.phase === 'accuracy' && S().meter.marker >= -0.01) g.press('Space');
      else g.step(1, false);
      if (S().state === 'flight') strike = clip();
    }
    for (let i = 0; i < 2000 && S().state !== 'walk'; i++) g.step(1, false);
    g.step(40, false);
    return { placing, address, top, strike, walk: clip() };
  });
  expect(run.placing).toMatch(/^place_tee /);
  expect(run.address).toMatch(/^address /);
  expect(run.top).toMatch(/^swing /);
  expect(run.strike).toBe(`swing ${META.clips.swing.markers.impact.toFixed(3)}`);
  expect(run.walk).toMatch(/^walk(_slow)? /);
  await step(page, 0);
  expect((await state(page)).state).toBe('walk');
  expect(errors).toEqual([]);
});

test('?golfer=simple keeps the golfer built in code @hook', async ({ page }) => {
  const errors = await openManual(page, 'golfer=simple');
  await expect(page.locator('body')).toHaveAttribute('data-golfer', 'simple');
  expect(errors).toEqual([]);
});

test('the Sculta models load by default, and ?models=procedural keeps the code-built ones @hook', async ({ page }) => {
  let errors = await openManual(page);
  await expect(page.locator('body')).toHaveAttribute('data-models', 'sculta', { timeout: 60_000 });
  expect(errors).toEqual([]);
  errors = await openManual(page, 'models=procedural');
  await expect(page.locator('body')).toHaveAttribute('data-models', 'procedural');
  expect(errors).toEqual([]);
});
