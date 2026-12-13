// Medium Golf's fun test (M0): the title's mode, the caddie card and its controls (G the flag
// aimed at, F the shot shape), and the multi-flag rules: a bonus flag sunk within its target
// wins its prize (the toast, the card), over its target it ends the hole for nothing, and the
// first flag sunk ends the hole. A manual, seeded run (?manual=1&seed=1) stepped through
// window.game; ?flag=<id>&putt=<m> starts on that flag's green.
import { expect, test, type Page } from '@playwright/test';
import { click, openManual, press, state, step, stepUntil, teeOff } from './helpers/hook';

interface MediumState {
  grit: number;
  coins: number;
  prizes: { flagId: string; label: string }[];
  target: string;
  shape: string;
  clubKey: string;
  flags: { id: string; target: number; prize: string }[];
  results: ({ flag: string; strokes: number; won: boolean; prize: string | null } | null)[];
  lastFlag: { flag: string; strokes: number; won: boolean; prize: string | null } | null;
}
const medium = async (page: Page): Promise<MediumState> => (await state(page)).medium as MediumState;

/** A putt held `steps` steps, then on until the ball stops or drops: the state then. */
async function puttFor(page: Page, steps: number): Promise<string> {
  await page.evaluate(n => window.game!.hold('Space', n), steps);
  await stepUntil(page, ['address', 'walk', 'holed', 'replay', 'card', 'finished']);
  if ((await state(page)).state === 'walk') await stepUntil(page, ['address', 'holed']);
  return (await state(page)).state;
}

test('the title opens Medium Golf with ?mode=medium; the caddie card lists the flags; G and F @medium', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await openManual(page, 'mode=medium');
  await expect(page.locator('#diff-medium')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#title-name')).toHaveText('Medium Golf');
  await expect(page.locator('#t-holes')).toHaveText('3');
  await teeOff(page);
  const m = await medium(page);
  expect(m.flags.map(f => f.id)).toEqual(['home', 'blue', 'gold']);
  expect(m.grit).toBe(8);
  await expect(page.locator('#caddie')).toBeVisible();
  await expect(page.locator('#caddie li')).toHaveCount(3);
  await expect(page.locator('#caddie li.on')).toHaveAttribute('data-flag', 'home');
  const home = Number(await page.locator('#h-dist').textContent());
  await press(page, 'KeyG');
  await step(page, 2);
  expect((await medium(page)).target).toBe('blue');
  await expect(page.locator('#caddie li.on')).toHaveAttribute('data-flag', 'blue');
  await expect.poll(async () => Number(await page.locator('#h-dist').textContent())).not.toBe(home);
  // a flag tapped on the card is aimed at
  await page.locator('#caddie li[data-flag="gold"]').dispatchEvent('pointerdown');
  await step(page, 2);
  expect((await medium(page)).target).toBe('gold');
  // F: full, punch, flop, full (the shape button says so)
  await press(page, 'KeyF');
  await step(page, 2);
  expect((await medium(page)).shape).toBe('punch');
  expect((await medium(page)).clubKey).toMatch(/:punch$/);
  await expect(page.locator('#shape-btn')).toHaveAttribute('data-shape', 'punch');
  await click(page, 'shape-btn');
  await step(page, 2);
  expect((await medium(page)).shape).toBe('flop');
  expect(errors).toEqual([]);
});

test('a bonus flag sunk within its target wins its prize; the first flag sunk ends the hole @medium', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await openManual(page, 'mode=medium&flag=blue&putt=0.6');
  await teeOff(page);
  expect((await medium(page)).target).toBe('blue');
  expect(await puttFor(page, 14)).toBe('holed');
  const m = await medium(page);
  expect(m.lastFlag?.flag).toBe('blue');
  expect(m.lastFlag?.won).toBe(true);
  expect(m.prizes.map(p => p.flagId)).toEqual(['blue']);
  // the hole is over at the first flag sunk: Home was never played to
  expect((await state(page)).scores[0]).toBe(m.lastFlag!.strokes);
  await expect(page.locator('#prize-toast')).toBeVisible();
  await expect(page.locator('#prize-toast')).toContainText('Prize won');
  await expect(page.locator('#prize-toast')).toContainText('Common draft');
  await stepUntil(page, ['card']);
  await expect(page.locator('#sc-medium')).toContainText('Blue in');
  await expect(page.locator('#sc-medium')).toContainText('Common draft');
  expect(errors).toEqual([]);
});

test('over its target a bonus flag still ends the hole, for no prize @medium', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await openManual(page, 'mode=medium&flag=blue&putt=3');
  await teeOff(page);
  // two feeble putts (target 2 gone), then in
  expect(await puttFor(page, 2)).toBe('address');
  expect(await puttFor(page, 2)).toBe('address');
  let s = 'address';
  for (let i = 0; i < 8 && s === 'address'; i++) s = await puttFor(page, 22);
  expect(s).toBe('holed');
  const m = await medium(page);
  expect(m.lastFlag?.flag).toBe('blue');
  expect(m.lastFlag!.strokes).toBeGreaterThan(2);
  expect(m.lastFlag?.won).toBe(false);
  expect(m.prizes).toEqual([]);
  expect(m.grit).toBeLessThan(8);
  await expect(page.locator('#prize-toast')).toContainText('No prize');
  expect(errors).toEqual([]);
});
