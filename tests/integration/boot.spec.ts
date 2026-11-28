// Playwright: el build de un solo archivo abierto desde disco, con el viewport de un iPhone 11.
import { expect, test } from '@playwright/test';
import { IPHONE_11, open, snap, start } from './ayuda';

test.use(IPHONE_11);

test('arranca en el título sin errores de consola @boot', async ({ page }) => {
  const errors = await open(page, 'manual=1');

  expect(await page.evaluate(() => window.game!.scene)).toBe('title');
  const box = await page.locator('#world canvas').boundingBox();
  expect(box && box.width > 0 && box.height > 0).toBe(true);
  await expect(page.locator('.title:not([hidden])')).toBeVisible();
  await expect(page.locator('.hud')).toBeVisible();
  expect(errors).toEqual([]);
});

test('el canvas respeta el píxel de arte entero en un iPhone 11', async ({ page }) => {
  await open(page, 'manual=1');

  const m = await page.evaluate(() => {
    const c = document.querySelector('#world canvas') as HTMLCanvasElement;
    const r = c.getBoundingClientRect();
    return { w: c.width, h: c.height, cssW: r.width, cssH: r.height, dpr: devicePixelRatio };
  });

  expect(m.w).toBe(276); // 828 px físicos / 3
  expect((m.cssW * m.dpr) / m.w).toBeCloseTo(3, 5); // cada píxel de arte = 3 píxeles físicos
  expect(m.h).toBe(597);
});

test('el título cede al tocar y el juego queda en marcha', async ({ page }) => {
  const errors = await open(page, 'manual=1&seed=7');
  await start(page);

  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
  expect((await snap(page)).coins).toBe(0);
  expect(errors).toEqual([]);
});
