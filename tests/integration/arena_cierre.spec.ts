// Cómo termina la pelea: la caída cuenta al perder (decisión 27); al vencer no se abre ninguna carta (la 15 queda en el
// diario al terminar la película) y la victoria ya está guardada mientras se apaga el HUD.
import { expect, test } from '@playwright/test';
import { IPHONE_11, build, snap } from './ayuda';
import { QUERY, abrir, arena, entrar, llevarHastaCaida, vencer } from './camino_arena';
import { info, saltar } from './pelicula_ayuda';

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

test('al vencer no se abre ninguna carta: la 15 queda en el diario al terminar la película @arena', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  await page.evaluate(() => {
    const w = window as unknown as { aperturas: string[] };
    w.aperturas = [];
    new MutationObserver(rs => { for (const r of rs) if (r.attributeName === 'data-card') w.aperturas.push((r.target as HTMLElement).dataset.card ?? ''); })
      .observe(document.querySelector('.card-veil')!, { attributes: true });
  });
  await vencer(page);
  await saltar(page);
  await page.evaluate(() => window.game!.step(2, true));
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => (window as unknown as { aperturas: string[] }).aperturas)).toEqual([]);
  await expect(page.locator('.card-veil')).toBeHidden();
  expect((await snap(page)).cards.found).toContain(15);
  expect(errores, errores.join('\n')).toEqual([]);
});

test('cerrar la app justo al vencer (con el HUD apagándose) ya guarda la victoria: al volver entra la película desde el principio @arena', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  await page.evaluate(() => window.game!.__vencerJefe!());
  expect((await info(page)).fase).toBe('sale');
  const g = await page.evaluate(() => JSON.parse(localStorage.getItem('bosque.save.v2')!).state as { mode: string; arena: { won: boolean; terminado: boolean } });
  expect(g.mode).toBe('play');
  expect(g.arena).toMatchObject({ won: true, terminado: false });
  await page.goto(build(QUERY.slice(1)));
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  await expect.poll(async () => (await info(page)).fase, { timeout: 15000 }).toBe('pelicula');
  expect((await info(page)).t).toBeLessThan(3000);
  expect(await page.evaluate(() => window.game!.scene)).toBe('final');
  expect(errores, errores.join('\n')).toEqual([]);
});
