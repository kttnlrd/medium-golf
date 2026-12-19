// Medium Golf's run on screen at desktop sizes, a small window and a phone held sideways (held
// upright the game asks for it sideways): at address the run's strip and the flags card sit inside the screen and clear of
// every other panel; on the card the power-up picks are touch-sized, side by side or stacked
// without overlapping, inside the screen. A screenshot of each goes to
// test-results/rogue-<size>-<where>.png; at 1280x720 the pick card is also compared with its
// saved picture (the page's HTML only: the 3D view behind it is masked).
import { expect, test, type Page } from '@playwright/test';
import { openManual, press, state, stepUntil } from './helpers/hook';

const PANELS = ['#card', '#wind', '#map', '#club', '#swing-card', '#swing-btn', '#aim-left', '#aim-right', '#mute', '#view-btn', '#caddie', '#shape-btn'];
type Box = { sel: string; x: number; y: number; w: number; h: number };

const boxesOf = (page: Page, sels: string[]): Promise<Box[]> =>
  page.evaluate(list => {
    const out: { sel: string; x: number; y: number; w: number; h: number }[] = [];
    for (const sel of list)
      document.querySelectorAll(sel).forEach((el, i) => {
        const h = el as HTMLElement;
        if (!h.offsetParent && getComputedStyle(h).position !== `fixed`) return;
        const r = h.getBoundingClientRect();
        if (r.width && r.height) out.push({ sel: `${sel}${i ? `#${i}` : ``}`, x: r.x, y: r.y, w: r.width, h: r.height });
      });
    return out;
  }, sels);
const overlap = (a: Box, b: Box) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
function inside(b: Box, w: number, h: number): void {
  expect(b.x, `${b.sel} left`).toBeGreaterThanOrEqual(0);
  expect(b.y, `${b.sel} top`).toBeGreaterThanOrEqual(0);
  expect(b.x + b.w, `${b.sel} right`).toBeLessThanOrEqual(w + 0.5);
  expect(b.y + b.h, `${b.sel} bottom`).toBeLessThanOrEqual(h + 0.5);
}

const SIZES = [
  { name: 'desktop-1280x720', viewport: { width: 1280, height: 720 }, touch: false },
  { name: 'window-640x360', viewport: { width: 640, height: 360 }, touch: false },
  { name: 'phone-landscape-844x390', viewport: { width: 844, height: 390 }, touch: true },
  { name: 'small-phone-landscape-568x320', viewport: { width: 568, height: 320 }, touch: true },
];

for (const size of SIZES) {
  test.describe(size.name, () => {
    test.use({ viewport: size.viewport, hasTouch: size.touch, isMobile: size.touch });

    test(`the run's strip and the pick card fit at ${size.name} @medium @rogue`, async ({ page }) => {
      test.setTimeout(240_000);
      const errors = await openManual(page, 'mode=medium&flag=home&putt=0.6');
      const { width, height } = size.viewport;
      await press(page, 'Enter');
      await stepUntil(page, ['flyover']);
      await press(page, 'Space');
      await stepUntil(page, ['address']);
      await expect(page.locator('#rogue-strip')).toBeVisible();
      await page.screenshot({ path: `test-results/rogue-${size.name}-address.png` });
      // the strip and the flags card: inside the screen, clear of every other panel
      const [strip] = await boxesOf(page, ['#rogue-strip']),
        others = await boxesOf(page, PANELS);
      inside(strip, width, height);
      const clashes = others.filter(b => overlap(strip, b)).map(b => `#rogue-strip / ${b.sel}`);
      const caddie = others.find(b => b.sel === '#caddie');
      if (caddie) {
        inside(caddie, width, height);
        for (const b of others) if (b !== caddie && overlap(caddie, b)) clashes.push(`#caddie / ${b.sel}`);
      }
      expect(clashes).toEqual([]);

      // hole out (an ace on Home): the card and its picks
      await page.evaluate(() => window.game!.hold('Space', 14));
      await stepUntil(page, ['card', 'finished'], 6000);
      expect((await state(page)).state).toBe('card');
      await expect(page.locator('#sc-rogue .rg-offer').first()).toBeVisible();
      // (on a small screen the card scrolls: the picks brought into view)
      await page.locator('#sc-rogue .rg-offers').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `test-results/rogue-${size.name}-card.png` });
      const offers = await boxesOf(page, ['#sc-rogue .rg-offer']);
      expect(offers).toHaveLength(3);
      for (const b of offers) {
        inside(b, width, height);
        expect(b.h, `${b.sel} height`).toBeGreaterThanOrEqual(44);
        expect(b.w, `${b.sel} width`).toBeGreaterThanOrEqual(44);
      }
      for (let i = 0; i < offers.length; i++) for (let j = i + 1; j < offers.length; j++) expect(overlap(offers[i], offers[j]), `${offers[i].sel} / ${offers[j].sel}`).toBe(false);
      if (size.name === 'desktop-1280x720') await expect(page.locator('#sc-rogue')).toHaveScreenshot('rogue-card.png', { maxDiffPixelRatio: 0.02, mask: [page.locator('canvas')] });
      expect(errors).toEqual([]);
    });
  });
}
