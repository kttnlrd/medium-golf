// Medium Golf's roguelike run in the page: the run's strip, three targets on the hole, the
// pick of three power-ups on the card after a hole at par or better, the pick in play on the
// next hole, a hole over par ending the run, and a run saved mid-hole carried on after a
// reload (Continue round). A manual, seeded run stepped through
// window.game; ?flag=home&putt=<m> starts on the Home green.
import { expect, test, type Page } from '@playwright/test';
import { click, openManual, state, stepUntil, teeOff } from './helpers/hook';

interface Rogue {
  holes: number;
  lap: number;
  toPar: number;
  status: string;
  offers: string[] | null;
  active: string[];
  next: string[];
  credit: number;
  bag: { id: string; durability: number }[];
  targets: unknown[];
}
const rogue = async (page: Page): Promise<Rogue> => (await state(page)).rogue as Rogue;

async function puttFor(page: Page, steps: number): Promise<string> {
  await page.evaluate(n => window.game!.hold('Space', n), steps);
  await stepUntil(page, ['address', 'walk', 'holed', 'replay', 'card', 'finished']);
  if ((await state(page)).state === 'walk') await stepUntil(page, ['address', 'holed']);
  return (await state(page)).state;
}

test('a hole at par or better offers three power-ups; the one picked plays on the next hole @medium @rogue', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await openManual(page, 'mode=medium&flag=home&putt=0.6');
  await teeOff(page);
  let r = await rogue(page);
  expect(r).toMatchObject({ holes: 0, lap: 0, toPar: 0, status: 'playing' });
  expect(r.targets).toHaveLength(3);
  expect(r.bag.every(c => c.durability === 100)).toBe(true);
  await expect(page.locator('#rogue-strip')).toBeVisible();
  expect(await puttFor(page, 14)).toBe('holed');
  await stepUntil(page, ['card', 'finished']);
  r = await rogue(page);
  expect(r.status).toBe('playing');
  expect(r.toPar).toBeLessThanOrEqual(0);
  expect(r.offers).toHaveLength(3);
  await expect(page.locator('#sc-rogue .rg-offer')).toHaveCount(3);
  const picked = r.offers![0];
  await page.locator('#sc-rogue .rg-offer').first().click();
  await stepUntil(page, ['flyover', 'address']);
  const st = await state(page);
  expect(st.hole).toBe(2);
  r = await rogue(page);
  expect(r.holes).toBe(1);
  expect(r.offers).toBeNull();
  if (picked !== 'new-club') expect(r.active).toEqual([picked]);
  expect(errors).toEqual([]);
});

test('a hole over par ends the run; the card says so and the button starts a new one @medium @rogue', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await openManual(page, 'mode=medium&flag=home&putt=3');
  await teeOff(page);
  // feeble putts until the hole is over par, then in (or picked up)
  let s = 'address';
  for (let i = 0; i < 4 && s === 'address'; i++) s = await puttFor(page, 2);
  for (let i = 0; i < 10 && s === 'address'; i++) s = await puttFor(page, 22);
  await stepUntil(page, ['card', 'finished']);
  const r = await rogue(page);
  expect(r.status).toBe('over');
  expect(r.toPar).toBeGreaterThan(0);
  expect((await state(page)).state).toBe('finished');
  await expect(page.locator('#sc-rogue .rg-over')).toBeVisible();
  await expect(page.locator('#sc-rogue .rg-offer')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a run saved mid-hole comes back after a reload: Continue round, the same run, the same stroke @medium @rogue', async ({ page }) => {
  test.setTimeout(240_000);
  let errors = await openManual(page, 'mode=medium&flag=home&putt=3');
  await teeOff(page);
  // one short putt (it stops well short of the cup): stroke 2, saved at address with the run
  expect(await puttFor(page, 7)).toBe('address');
  const before = await rogue(page),
    st = await state(page);
  expect(st.stroke).toBe(2);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('golf.save') ?? 'null'));
  expect(saved?.round?.difficulty).toBe('medium');
  expect(saved?.round?.stroke).toBe(2);
  expect(saved?.round?.rogue?.status).toBe('playing');
  // the page again: Continue round takes it up
  errors = await openManual(page, 'mode=medium');
  await expect(page.locator('#continue')).toBeVisible();
  await click(page, 'continue');
  await stepUntil(page, ['address'], 6000);
  const after = await state(page);
  expect(after.hole).toBe(st.hole);
  expect(after.stroke).toBe(2);
  expect(after.ball!.x).toBeCloseTo(st.ball!.x, 2);
  expect(after.ball!.z).toBeCloseTo(st.ball!.z, 2);
  const r = await rogue(page);
  expect(r).toMatchObject({ holes: before.holes, lap: before.lap, toPar: before.toPar, status: 'playing', credit: before.credit, active: before.active });
  expect(r.bag).toEqual(before.bag);
  expect(errors).toEqual([]);
});
