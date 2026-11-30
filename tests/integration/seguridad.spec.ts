// Seguridad del guardado en el build (no en desarrollo): un enlace no puede borrar la partida
// y un guardado manipulado se descarta sin romper el juego.
import { expect, test, type Page } from '@playwright/test';
import { IPHONE_11, build, open, snap } from './ayuda';

test.use(IPHONE_11);

const SAVE = 'bosque.save.v2';
const BACKUP = 'bosque.save.backup';

/** Juega un instante con el bucle real y deja una partida guardada con 42 monedas. */
/**
 * Deja un texto como partida guardada. Lo hace desde una página en modo manual, que no guarda:
 * la página normal reescribiría la partida al salir (pagehide) y taparía el texto plantado.
 */
async function plantar(page: Page, text: string): Promise<void> {
  await open(page, 'manual=1');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [SAVE, text]);
}

async function guardarPartida(page: Page): Promise<string> {
  await open(page, 'seed=7');
  await page.locator('.title:not([hidden])').click();
  await page.evaluate(() => { (window.game!.state as { coins: number }).coins = 42; });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  const text = await page.evaluate(k => localStorage.getItem(k), SAVE);
  expect(text).not.toBeNull();
  return text as string;
}

test('abrir el juego con ?reset=1 no borra la partida en un build', async ({ page }) => {
  await guardarPartida(page);

  // El enlace que alguien podría mandar por chat.
  await page.goto(build('reset=1'));
  await expect.poll(() => page.evaluate(() => typeof window.game?.step), { timeout: 20000 }).toBe('function');

  expect(await page.evaluate(k => localStorage.getItem(k), SAVE)).not.toBeNull();
  await expect(page.locator('.title:not([hidden]) .title-tap')).toHaveText('Toca para seguir');
  expect((await snap(page)).coins).toBe(42);
});

const manipulados: [string, (save: string) => string][] = [
  ['JSON truncado', s => s.slice(0, Math.floor(s.length / 2))],
  ['tipos erróneos', s => { const o = JSON.parse(s); o.state.player = 'x'; o.state.trees = { length: 5 }; return JSON.stringify(o); }],
  ['monedas infinitas', s => s.replace(/"coins":\d+/, '"coins":1e999')],
  ['arrays enormes', s => { const o = JSON.parse(s); o.state.trees = Array(20000).fill(o.state.trees[0]); return JSON.stringify(o); }],
  ['__proto__ en el estado', s => s.replace('"state":{', '"state":{"__proto__":{"coins":999999},')],
  ['árbol de un tipo que no existe', s => { const o = JSON.parse(s); o.state.trees[0].kind = 'constructor'; return JSON.stringify(o); }],
];

for (const [nombre, alterar] of manipulados) {
  test(`un guardado manipulado (${nombre}) se descarta y empieza una partida nueva`, async ({ page }) => {
    const bad = alterar(await guardarPartida(page));
    await plantar(page, bad);

    const errors = await open(page, 'seed=7');

    // Partida nueva, sin rastro del guardado alterado, y el juego corre.
    await expect(page.locator('.title:not([hidden]) .title-tap')).toHaveText('Toca para empezar');
    expect(await page.evaluate(k => localStorage.getItem(k), SAVE)).toBeNull();
    const s = await snap(page);
    expect(s.coins).toBe(0);
    expect(s.trees.length).toBeGreaterThan(0);
    expect(s.trees.length).toBeLessThan(100);
    await page.locator('.title:not([hidden])').click();
    await expect.poll(async () => (await snap(page)).t).toBeGreaterThan(0.2);
    expect(await page.evaluate(() => (Object.prototype as { coins?: number }).coins)).toBeUndefined();
    expect(errors).toEqual([]);
  });
}

test('el guardado descartado queda apartado como respaldo, salvo que sea enorme', async ({ page }) => {
  const good = await guardarPartida(page);
  const bad = good.slice(0, good.length - 5);
  await plantar(page, bad);
  await open(page, 'seed=7');
  expect(await page.evaluate(k => localStorage.getItem(k), BACKUP)).toBe(bad);

  // Uno gigante no se copia: duplicarlo podría llenar el almacenamiento del navegador.
  const huge = `{"version":1,"state":"${'x'.repeat(300_000)}"}`;
  await plantar(page, huge);
  await open(page, 'seed=7');
  expect(await page.evaluate(k => localStorage.getItem(k), SAVE)).toBeNull();
  expect(await page.evaluate(k => localStorage.getItem(k), BACKUP)).toBe(bad);
});
