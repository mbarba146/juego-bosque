// Corrida guiada (?manual=1&seed=7): con el joystick del hook, tala, vende leña y compra la mochila.
// También prueba el joystick táctil de verdad, la carta y el guardado.
import { expect, test, type Page } from '@playwright/test';
import { IPHONE_11, corridaLeyendo, open, snap, start, wait, type Corrida, type Snap } from './ayuda';
import { SAVE_VERSION } from '../../src/game/guardado';
test.use(IPHONE_11);

/** Juega con el joystick y lee cada carta que cae, hasta comprar la mochila. */
const corrida = (page: Page): Promise<Corrida> => corridaLeyendo(page, ['mochila'], r => r.bought.includes('mochila'));

test('una corrida guiada tala, vende leña y compra la mochila', async ({ page }) => {
  const errors = await open(page, 'manual=1&seed=7');
  await start(page);

  const r = await corrida(page);

  expect(r.bought).toContain('mochila');
  expect(r.stats.trees).toBeGreaterThanOrEqual(2);
  expect(r.stats.animals).toBe(0); // la Linde no tiene animales: lo primero que se vende es leña
  expect(r.stats.sales).toBeGreaterThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('la misma semilla repite exactamente la misma corrida', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  const primera = await corrida(page);

  await open(page, 'manual=1&seed=7');
  await start(page);
  const segunda = await corrida(page);

  expect(segunda).toEqual(primera);
});

test('el joystick táctil mueve al jugador y se suelta al levantar el dedo', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  const antes = await snap(page);

  await page.mouse.move(207, 700);
  await page.mouse.down();
  await page.mouse.move(207 + 50, 700, { steps: 4 });
  await wait(page, 30);
  const durante = await snap(page);
  await page.mouse.up();
  await wait(page, 30);
  const despues = await snap(page);

  expect(durante.player.x).toBeGreaterThan(antes.player.x + 10);
  expect(despues.player.x).toBeCloseTo(durante.player.x, 3); // soltó: ya no avanza
});

test('al recoger una carta se pausa el juego: un toque completa el texto y otro la cierra', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const st = window.game!.state as { cards: { loot: { id: number; x: number; y: number } | null }; player: { x: number; y: number } };
    st.cards.loot = { id: 1, x: st.player.x, y: st.player.y };
  });
  await wait(page, 2);
  expect(await page.evaluate(() => window.game!.scene)).toBe('card');
  const t0 = (await snap(page)).t;
  await wait(page, 120);
  expect((await snap(page)).t).toBe(t0); // pausado

  const veil = page.locator('.card-veil');
  await expect(veil).toHaveAttribute('data-complete', 'false'); // todavía escribiéndose
  await page.waitForTimeout(500);
  await veil.click();
  await expect(veil).toHaveAttribute('data-complete', 'true');
  await page.waitForTimeout(500);
  await veil.click();

  await expect(veil).toBeHidden();
  expect(await page.evaluate(() => window.game!.scene)).toBe('resume'); // tres puntos antes de seguir
  await wait(page, 60);
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
  expect((await snap(page)).cards.found).toEqual([1]);
});

test('el diario abre con el botón de cartas, pausa el juego y vuelve', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => { (window.game!.state as { cards: { found: number[] } }).cards.found = [1, 2]; });
  await wait(page, 1);

  await page.getByRole('button', { name: /Diario/ }).click();
  await expect(page.locator('.diary')).toBeVisible();
  expect(await page.evaluate(() => window.game!.scene)).toBe('diary');
  await expect(page.locator('.diary .slot.found')).toHaveCount(2);
  await expect(page.locator('.diary .slot.locked')).toHaveCount(13);

  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.locator('.diary')).toBeHidden();
  expect(await page.evaluate(() => window.game!.scene)).toBe('resume');
  await wait(page, 60);
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
});

test('guarda al salir de la página y ofrece seguir al volver', async ({ page }) => {
  await open(page, 'seed=7');
  await page.locator('.title:not([hidden])').click();
  await page.evaluate(() => { (window.game!.state as { coins: number }).coins = 42; });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));

  // El modo manual no guarda (determinismo); este es el modo normal, con el bucle en marcha.
  const crudo = await page.evaluate(() => localStorage.getItem('bosque.save.v2'));
  expect(crudo).not.toBeNull();
  expect(JSON.parse(crudo as string).version).toBe(SAVE_VERSION);

  await page.reload();
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  await expect(page.locator('.title:not([hidden]) .title-tap')).toHaveText('Toca para seguir');
  expect(((await snap(page)) as Snap).coins).toBe(42);
});
