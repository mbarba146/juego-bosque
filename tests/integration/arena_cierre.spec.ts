// Cómo termina la pelea: la caída cuenta al perder (decisión 27), la carta del jefe se abre una sola vez
// y recargar a media escena final la repite desde el principio.
import { expect, test } from '@playwright/test';
import { IPHONE_11, build, snap } from './ayuda';
import { abrir, arena, entrar, llevarHastaCaida, vencer } from './camino_arena';

test.use(IPHONE_11);
test.setTimeout(240_000);

const guardado = (page: import('@playwright/test').Page): Promise<{ deaths: number; inside: boolean; paid: boolean }> =>
  page.evaluate(() => (JSON.parse(localStorage.getItem('bosque.save.v2')!) as { state: { arena: { deaths: number; inside: boolean; paid: boolean } } }).state.arena);

test('la caída cuenta en cuanto se pierde, aunque se cierre la app en la pantalla de caída @arena', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  await llevarHastaCaida(page);
  // La pantalla de caída sigue abierta y la partida ya lo sabe.
  expect(await arena(page)).toMatchObject({ deaths: 1, inside: false, paid: false });
  expect(await guardado(page)).toMatchObject({ deaths: 1, inside: false, paid: false });
  await page.reload();
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  expect(await arena(page)).toMatchObject({ deaths: 1, inside: false, paid: false });
  expect((await snap(page)).mode).toBe('play');
  expect(errores, errores.join('\n')).toEqual([]);
});

test('la carta del jefe se abre una sola vez al vencer @arena', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  await page.evaluate(() => {
    const w = window as unknown as { aperturas: string[] };
    w.aperturas = [];
    new MutationObserver(rs => { for (const r of rs) if (r.attributeName === 'data-card') w.aperturas.push((r.target as HTMLElement).dataset.card ?? ''); })
      .observe(document.querySelector('.card-veil')!, { attributes: true });
  });
  await vencer(page);
  await expect(page.locator('.card-veil')).toBeVisible();
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => (window as unknown as { aperturas: string[] }).aperturas)).toEqual(['15']);
  expect(errores, errores.join('\n')).toEqual([]);
});

test('recargar a media escena final la repite desde el principio @arena', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  await vencer(page);
  const veil = page.locator('.card-veil');
  await page.waitForTimeout(500);
  await veil.click();
  await page.waitForTimeout(500);
  await veil.click();
  await expect(veil).toBeHidden();
  expect(await page.evaluate(() => window.game!.scene)).toBe('final');
  await page.evaluate(() => window.game!.step(120, true)); // un rato dentro de la escena, sin terminarla
  expect(await page.evaluate(() => window.game!.scene)).toBe('final');
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await page.goto(build('manual=1&seed=7&persist=1&scene=play'));
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  expect(await page.evaluate(() => window.game!.scene)).toBe('final');
  expect(await page.evaluate(() => (window.game!.state as { final: { paso: number } | null }).final?.paso)).toBe(0);
  expect(errores, errores.join('\n')).toEqual([]);
});
