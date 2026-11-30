// Escena final (build de un solo archivo): vence con la ayuda de pruebas, lee la carta, pasa la escena entera sin errores
// de consola, llega al título, vuelve a entrar y camina. Capturas de cada paso en $CAPTURAS_DIR/final-*.png (por omisión test-results/capturas).
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { IPHONE_11, build, open, snap } from './ayuda';
import { vencer } from './camino_arena';
import { cargarGuardado, conEntradaPagada } from './preparados';

test.use(IPHONE_11);

const CAPTURAS = process.env.CAPTURAS_DIR ?? 'test-results/capturas';
const textos = JSON.parse(readFileSync('data/textos.json', 'utf8')) as { final: { pasos: { id: string; ms: number }[] } };
const PASOS = textos.final.pasos;

test('vence, lee la carta, pasa la escena completa, llega al título, vuelve a entrar y camina @final', async ({ page }) => {
  await cargarGuardado(page, conEntradaPagada());
  const errores = await open(page, '?manual=1&seed=7&persist=1&scene=play');
  await page.evaluate(() => {
    const g = window.game!;
    g.joystick(0, -1);
    for (let i = 0; i < 900 && g.scene !== 'arena'; i++) g.step(1, false);
    g.joystick(0, 0);
    g.step(2, true);
  });
  await vencer(page);
  const veil = page.locator('.card-veil');
  await expect(veil).toBeVisible();
  await page.waitForTimeout(500);
  await veil.click();
  await page.waitForTimeout(500);
  await veil.click();
  await expect(veil).toBeHidden();
  expect(await page.evaluate(() => window.game!.scene)).toBe('final');

  // Cada paso: se avanza hasta su mitad, se dibuja y se captura.
  for (let i = 1; i < PASOS.length; i++) {
    const { id, ms } = PASOS[i];
    await page.evaluate(({ i, ms }) => {
      const g = window.game!;
      const st = (): { final: { paso: number; ms: number } | null } => g.state as { final: { paso: number; ms: number } | null };
      for (let n = 0; n < 4000 && st().final && st().final!.paso < i; n++) g.step(1, false);
      for (let n = 0; n < 4000 && st().final && st().final!.paso === i && st().final!.ms < ms * 0.6; n++) g.step(1, false);
      g.step(1, true);
    }, { i, ms });
    await page.screenshot({ path: `${CAPTURAS}/final-${String(i).padStart(2, '0')}-${id}.png` });
  }
  // Créditos y fin.
  await page.evaluate(() => {
    const g = window.game!;
    for (let n = 0; n < 2000 && g.scene === 'final'; n++) g.step(1, false);
    g.step(1, true);
  });
  expect(await page.evaluate(() => window.game!.scene)).toBe('title');
  await page.screenshot({ path: `${CAPTURAS}/final-99-titulo.png` });
  const fin = await page.evaluate(() => window.game!.state as { mode: string; arena: { terminado: boolean; won: boolean } });
  expect(fin.mode).toBe('play');
  expect(fin.arena).toMatchObject({ terminado: true, won: true });

  // Vuelve a entrar: el guardado terminado carga en estado final y se camina.
  await page.goto(build('manual=1&seed=7&persist=1'));
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  await page.evaluate(() => { const g = window.game!; g.press('Enter'); g.step(1); });
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
  const a = await snap(page);
  await page.evaluate(() => { const g = window.game!; g.joystick(1, 0); g.step(60, false); g.joystick(0, 0); g.step(1, true); });
  const b = await snap(page);
  expect(b.player.x).toBeGreaterThan(a.player.x);
  await page.screenshot({ path: `${CAPTURAS}/final-100-mundo-final.png` });
  expect(errores, errores.join('\n')).toEqual([]);
});
