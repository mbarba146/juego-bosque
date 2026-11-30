// Parte 1 de la v2: abrir la zona 2 vendiendo leña (?manual=1&seed=7), la pausa que se nota y la celebración que se salta.
import { expect, test, type Page } from '@playwright/test';
import { IPHONE_11, corridaLeyendo, open, snap, start, wait, type Corrida } from './ayuda';

test.use(IPHONE_11);

/** Sigue el plan mochila, hacha de hierro y camino a la zona 2, y lee cada carta que cae. */
const corrida = (page: Page): Promise<Corrida> => corridaLeyendo(page, ['mochila', 'hacha_hierro', 'camino_z2'], r => r.deepest >= 2);

test('una corrida guiada vende leña y abre la zona 2 con su celebración', async ({ page }) => {
  const errors = await open(page, 'manual=1&seed=7');
  await start(page);
  const r = await corrida(page);
  expect(r.deepest).toBe(2);
  expect(r.mode).toBe('zone');
  expect(r.bought).toEqual(expect.arrayContaining(['mochila', 'hacha_hierro', 'camino_z2']));
  expect(r.found.length).toBeGreaterThanOrEqual(1); // la primera carta cae a los 15 s y se leyó con toques
  await expect(page.locator('.cine')).toBeVisible();
  await wait(page, 30);
  await page.locator('.cine').click(); // pasada la guarda de 0,3 s, un toque salta
  await wait(page, 60);
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
  await expect(page.locator('.cine')).toBeHidden();
  expect(errors).toEqual([]);
});

test('la pausa se nota: botón, PAUSA, mundo congelado y cuenta de tres puntos al seguir', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.getByRole('button', { name: 'Pausa' }).click();
  await wait(page, 1); // en modo manual el cartel se pone al dar el siguiente paso, como en cada cuadro del juego
  expect(await page.evaluate(() => window.game!.scene)).toBe('pause');
  await expect(page.locator('.pause-menu')).toBeVisible();
  await expect(page.locator('.pause-pill')).toBeVisible();
  const t0 = (await snap(page)).t;
  await wait(page, 120);
  expect((await snap(page)).t).toBe(t0);
  await page.getByRole('button', { name: 'Seguir' }).click();
  expect(await page.evaluate(() => window.game!.scene)).toBe('resume');
  await wait(page, 5);
  await expect(page.locator('.pause-pill .dots')).toBeVisible();
  await wait(page, 60);
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
  await expect(page.locator('.pause-pill')).toBeHidden();
});

test('la celebración no se salta en los primeros 0,3 s', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const s = window.game!.state as { mode: string; celebration: { zone: number; t: number } | null };
    s.mode = 'zone'; s.celebration = { zone: 3, t: 0 };
  });
  await wait(page, 2);
  await page.locator('.cine').click();
  expect(await page.evaluate(() => window.game!.scene)).toBe('zone');
  await wait(page, 600); // 10 s de juego: termina sola
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
});

test('con el bucle real en marcha, el cartel PAUSA aparece solo al tocar el botón', async ({ page }) => {
  await open(page, 'seed=7');
  await page.locator('.title:not([hidden])').click();
  await page.getByRole('button', { name: 'Pausa' }).click();
  await expect(page.locator('.pause-menu')).toBeVisible();
  await expect(page.locator('.pause-pill')).toBeVisible();
  await expect(page.locator('.pause-pill')).toContainText('PAUSA');
});
