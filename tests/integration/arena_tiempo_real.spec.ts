// La arena con el reloj de verdad (sin ?manual=1): la pausa por salir de la app, la cuenta de reanudar,
// el modo horizontal y el botón de pausa del HUD de combate. El tiempo del combate es `combate.tMs`.
import { expect, test, type Page } from '@playwright/test';
import { IPHONE_11, open } from './ayuda';
import { cargarGuardado, conEntradaPagada } from './preparados';

test.use(IPHONE_11);
test.setTimeout(120_000);

const tMs = (page: Page): Promise<number> => page.evaluate(() => (window.game!.combate as { tMs: number }).tMs);
const visibilidad = (page: Page, v: 'hidden' | 'visible'): Promise<void> => page.evaluate(estado => {
  Object.defineProperty(document, 'visibilityState', { get: () => estado, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}, v);

/** Abre con el reloj real, camina por el portón y espera la pelea. */
async function entrarEnVivo(page: Page): Promise<string[]> {
  await cargarGuardado(page, conEntradaPagada());
  const errores = await open(page, 'seed=7&persist=1&scene=play');
  await page.evaluate(() => window.game!.joystick(0, -1));
  await expect.poll(() => page.evaluate(() => window.game!.scene), { timeout: 60_000 }).toBe('arena');
  await page.evaluate(() => window.game!.joystick(0, 0));
  return errores;
}

/** El tiempo del combate avanza solo mientras nada lo pausa. */
async function correAlReloj(page: Page): Promise<void> {
  const a = await tMs(page);
  await page.waitForTimeout(500);
  expect(await tMs(page)).toBeGreaterThan(a);
}

async function quieto(page: Page, ms: number, motivo: string): Promise<void> {
  const a = await tMs(page);
  await page.waitForTimeout(ms);
  expect(await tMs(page), motivo).toBe(a);
}

test('ocultar la app durante la cuenta de reanudar deja la pelea quieta y cancela la cuenta @arena', async ({ page }) => {
  const errores = await entrarEnVivo(page);
  await correAlReloj(page);
  await visibilidad(page, 'hidden');
  await visibilidad(page, 'visible');
  await page.locator('.title:visible').click(); // "Toca para seguir": empieza la cuenta
  await expect(page.locator('.cb-cuenta')).toBeVisible();
  await visibilidad(page, 'hidden'); // sale otra vez antes de que acabe
  await expect(page.locator('.cb-cuenta')).toHaveCount(0);
  await quieto(page, 1800, 'la pelea corrió detrás del cartel');
  expect(errores, errores.join('\n')).toEqual([]);
});

test('en horizontal la pelea no corre y al volver a vertical sigue @arena', async ({ page }) => {
  const errores = await entrarEnVivo(page);
  await correAlReloj(page);
  await page.setViewportSize({ width: 896, height: 414 });
  await page.waitForTimeout(200);
  await quieto(page, 1000, 'la pelea corrió con el teléfono de lado');
  await page.setViewportSize({ width: 414, height: 896 });
  await page.waitForTimeout(200);
  await correAlReloj(page);
  expect(errores, errores.join('\n')).toEqual([]);
});

test('el botón de pausa del combate detiene la pelea y la cuenta 3·2·1 la reanuda @arena', async ({ page }) => {
  const errores = await entrarEnVivo(page);
  await correAlReloj(page);
  const boton = page.locator('.cb-pausa');
  await expect(boton).toBeVisible();
  expect(await boton.getAttribute('aria-label')).toBe('Pausa');
  const caja = (await boton.boundingBox())!;
  expect(Math.min(caja.width, caja.height)).toBeGreaterThanOrEqual(44);
  await boton.click();
  await expect(page.locator('.cb-pausa-velo')).toBeVisible();
  await quieto(page, 1000, 'la pausa no detuvo la pelea');
  await page.locator('.cb-pausa-velo').click();
  await expect(page.locator('.cb-cuenta')).toBeVisible();
  await quieto(page, 400, 'la pelea corrió durante la cuenta');
  await expect(page.locator('.cb-pausa-velo')).toHaveCount(0);
  const antes = await tMs(page);
  await expect.poll(() => tMs(page), { timeout: 5000 }).toBeGreaterThan(antes + 200);
  expect(errores, errores.join('\n')).toEqual([]);
});

test('con ?manual=1 el bucle de Phaser duerme: el tiempo solo corre con step() @arena', async ({ page }) => {
  const errores = await open(page, 'manual=1&seed=7');
  await page.evaluate(() => { window.game!.press('Enter'); window.game!.step(1); });
  const t = (): Promise<number> => page.evaluate(() => (window.game!.state as { t: number }).t);
  const a = await t();
  await page.waitForTimeout(800);
  await visibilidad(page, 'hidden'); // ni siquiera salir y volver a la página lo despierta
  await visibilidad(page, 'visible');
  await page.waitForTimeout(800);
  expect(await t()).toBe(a);
  await page.locator('.title:visible').click(); // salir de la página dejó el juego en pausa: se toca para seguir
  await page.evaluate(() => window.game!.step(200, true)); // la cuenta de reanudar y después el tiempo
  expect(await t()).toBeGreaterThan(a);
  expect(errores, errores.join('\n')).toEqual([]);
});
