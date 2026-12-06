// V17: capturas móviles (414×896, escala 2, móvil, puestas por CDP con Emulation.setDeviceMetricsOverride) del paso de
// la arena a la película y de vuelta al mundo, y memoria de JS (CDP Performance.getMetrics tras recolectar basura) antes,
// durante y después. Salida: $CAPTURAS_V17 (por omisión test-results/capturas-v17).
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { TIEMPOS } from '../../src/cinematica/planos/tiempos';
import { IPHONE_11 } from './ayuda';
import { abrir, entrar } from './camino_arena';
import { escena, info, mantener } from './pelicula_ayuda';

test.use(IPHONE_11);
test.setTimeout(150_000);
const SALIDA = process.env.CAPTURAS_V17 ?? 'test-results/capturas-v17';
const inicio = (id: string): number => TIEMPOS.slice(0, TIEMPOS.findIndex(t => t.id === id)).reduce((n, t) => n + t.ms, 0);
/** Lo que puede crecer la memoria de JS entre la arena y el mundo después de la película (el módulo de la película y sus
 *  tablas se quedan cargados; el reproductor, su lienzo y la arena se van). Más que esto sería una fuga. */
const CRECE_MB_MAX = 12;

test('capturas del paso de la arena a la película y de vuelta al mundo, y memoria de JS @v17', async ({ page }) => {
  mkdirSync(SALIDA, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 414, height: 896, deviceScaleFactor: 2, mobile: true });
  await cdp.send('Performance.enable');
  const mb = async (): Promise<number> => {
    await cdp.send('HeapProfiler.collectGarbage');
    const m = await cdp.send('Performance.getMetrics');
    return Math.round(m.metrics.find(x => x.name === 'JSHeapUsedSize')!.value / 104857.6) / 10;
  };
  const shot = (n: string): Promise<Buffer> => page.screenshot({ path: `${SALIDA}/${n}.png` });
  const errores = await abrir(page);
  await entrar(page);
  // El jefe rendido de verdad, junto a la lumbre (como en b9a_recorrido).
  const estado = await page.evaluate(() => {
    type C = { jefe: { fase: number; vida: number; estado: string; x: number; y: number }; jugador: { x: number; y: number } };
    const g = window.game!; const c = g.combate as unknown as C;
    g.hold('Space', true); for (let i = 0; i < 60 && c.jefe.estado === 'SENTADO'; i++) g.step(1, false); g.hold('Space', false);
    c.jefe.fase = 3; c.jefe.vida = 20.01; c.jefe.estado = 'NEUTRAL';
    c.jugador.x = c.jefe.x - 40; c.jugador.y = c.jefe.y;
    g.joystick(1, 0); g.step(1, false); g.joystick(0, 0); g.hold('Space', true);
    for (let i = 0; i < 600 && c.jefe.estado !== 'RENDIDO'; i++) { c.jefe.vida = Math.min(c.jefe.vida, 20.5); g.step(1, false); }
    g.hold('Space', false); g.step(60 * 5, true); // camina a la lumbre y se sienta
    return c.jefe.estado;
  });
  expect(estado).toBe('RENDIDO');
  const enArena = await mb();
  await page.evaluate(() => { window.game!.__vencerJefe!(); window.game!.step(1, true); });
  await page.waitForTimeout(250);
  await shot('v17-1a-jefe-rendido-hud-apagandose');
  await expect.poll(async () => (await info(page)).fase, { intervals: [20] }).toBe('blanco');
  await shot('v17-1b-sube-el-blanco');
  await expect.poll(async () => (await info(page)).fase, { timeout: 15000 }).toBe('pelicula');
  await page.waitForTimeout(3000); // la película corre a velocidad normal
  const durante = await mb();
  await page.evaluate(() => { const p = window.game!.__pelicula!; p.velocidad(0); p.ir(900); });
  await page.waitForTimeout(200);
  await shot('v17-2-p01-dentro-del-juego');
  await page.evaluate(ms => window.game!.__pelicula!.ir(ms), inicio('P3.8') + 3600);
  await page.waitForTimeout(200);
  await shot('v17-3-p38-a-media-pelicula');
  await mantener(page, 1400, () => shot('v17-4-anillo-de-saltar-a-medio-llenar'));
  await expect.poll(() => escena(page)).toBe('play');
  await page.evaluate(() => window.game!.step(1, true));
  await page.waitForTimeout(200);
  await shot('v17-5-mundo-terminado-al-volver');
  const despues = await mb();
  await page.getByRole('button', { name: /Diario/ }).click();
  await expect(page.locator('.diary')).toBeVisible();
  await expect(page.locator('.diary .slot.found')).toHaveCount(15);
  await shot('v17-6-diario-con-la-carta-15');
  console.log(`[V17] memoria de JS tras recolectar basura (MB): arena ${enArena} · película ${durante} · mundo después ${despues}`);
  expect(despues - enArena, 'la memoria no crece más de lo que pesa el módulo de la película').toBeLessThan(CRECE_MB_MAX);
  expect(errores, errores.join('\n')).toEqual([]);
});
