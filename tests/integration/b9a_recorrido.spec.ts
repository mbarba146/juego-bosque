// B9a: recorrido de capturas a 414x896 (escala 2, build completo) y medida de fps (software GL, indicativo).
// Salida: $CAPTURAS_B9A (por omisión docs/capturas/v3b/juego/recorrido). Comando: ver docs/build-v3b.md.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { IPHONE_11, balance, layout, open, start, wait } from './ayuda';
import { newState } from '../../src/game/estado';
import { QUERY, entrar } from './camino_arena';
import { cargarGuardado, conEntradaPagada, datos, recienLlegadoZ5 } from './preparados';

test.use(IPHONE_11);
test.setTimeout(150_000);
const SALIDA = process.env.CAPTURAS_B9A ?? 'docs/capturas/v3b/juego/recorrido';
mkdirSync(SALIDA, { recursive: true });
const shot = (page: Page, n: string): Promise<Buffer> => page.screenshot({ path: `${SALIDA}/${n}.png` });
type C = { jefe: { fase: number; vida: number; estado: string; x: number; y: number }; jugador: { x: number; y: number; vida: number }; resultado: string };
const VIDA_JEFE = JSON.parse(readFileSync('data/combate.json', 'utf8')).jefe.vida as number;

async function arenaPagada(page: Page): Promise<string[]> {
  const g = conEntradaPagada(); g.monte.entradaVista = true;
  await cargarGuardado(page, g);
  const e = await open(page, QUERY);
  await entrar(page);
  return e;
}

/** Despierta al jefe, lo deja en la fase dada con esa vida y avanza hasta el aviso de un ataque. */
async function hastaAviso(page: Page, fase: number, vida: number): Promise<void> {
  await page.evaluate(({ fase, vida }) => {
    const g = window.game!; const c = g.combate as unknown as C;
    g.hold('Space', true); for (let i = 0; i < 5; i++) g.step(1, false); g.hold('Space', false);
    c.jefe.fase = fase; c.jefe.vida = vida;
    for (let i = 0; i < 60 * 30 && c.jefe.estado !== 'TELEGRAPH'; i++) g.step(1, false);
    for (let i = 0; i < 25; i++) g.step(1, false);
    g.step(1, true);
  }, { fase, vida });
}

test('arena: fase 1 al entrar con las 20 rayas, fase 2 con ventisca, fase 3', async ({ page }) => {
  const errores = await arenaPagada(page);
  await page.evaluate(() => window.game!.step(30, true));
  await shot(page, '08-arena-fase1-entrar');
  expect(await page.evaluate(() => (window.game!.combate as unknown as C).jefe.vida)).toBe(VIDA_JEFE);
  await hastaAviso(page, 2, 140); await shot(page, '09-arena-fase2-ventisca');
  await hastaAviso(page, 3, 70); await shot(page, '10-arena-fase3');
  expect(errores, errores.join('\n')).toEqual([]);
});

test('rendido con confesión, carta 15 y final con Lucía y su burbuja', async ({ page }) => {
  const errores = await arenaPagada(page);
  await page.evaluate(() => {
    const g = window.game!; const c = g.combate as unknown as C;
    g.hold('Space', true); for (let i = 0; i < 60 && c.jefe.estado === 'SENTADO'; i++) g.step(1, false); g.hold('Space', false);
    c.jefe.fase = 3; c.jefe.vida = 20.01; c.jefe.estado = 'NEUTRAL';
    c.jugador.x = c.jefe.x - 40; c.jugador.y = c.jefe.y;
    g.joystick(1, 0); g.step(1, false); g.joystick(0, 0); g.hold('Space', true);
    for (let i = 0; i < 600 && c.jefe.estado !== 'RENDIDO'; i++) { c.jefe.vida = Math.min(c.jefe.vida, 20.5); g.step(1, false); }
    g.hold('Space', false); g.step(40, true);
  });
  await page.waitForTimeout(600);
  await shot(page, '11-rendido-confesion');
  await page.evaluate(() => window.game!.__vencerJefe!());
  await expect.poll(() => page.evaluate(() => window.game!.scene)).toBe('card');
  await page.evaluate(() => window.game!.step(1, true));
  const veil = page.locator('.card-veil');
  await expect(veil).toHaveAttribute('data-complete', 'true', { timeout: 40000 });
  await shot(page, '12-carta-15');
  await page.waitForTimeout(500); await veil.click(); await expect(veil).toBeHidden();
  for (const [k, nombre] of [[0.05, '13a-final-lucia-papa'], [0.7, '13b-final-lucia-tres-burbujas']] as const) {
    await page.evaluate(k => {
      const g = window.game!; type F = { final: { paso: number; ms: number } | null };
      const st = (): F => g.state as unknown as F;
      for (let n = 0; n < 9000 && st().final && st().final!.paso < 7; n++) g.step(1, false);
      for (let n = 0; n < 9000 && st().final && st().final!.paso === 7 && st().final!.ms < 6000 * k; n++) g.step(1, false);
      g.step(3, true);
    }, k);
    await page.waitForTimeout(300); // el reloj sigue corriendo en vivo
    await shot(page, nombre);
    await page.screenshot({ path: `${SALIDA}/${nombre}-zoom.png`, clip: { x: 100, y: 480, width: 314, height: 160 } });
  }
  expect(errores, errores.join('\n')).toEqual([]);
});

test('carta 10 (la de la firma imitada) abierta', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const st = window.game!.state as { cards: { found: number[]; loot: unknown }; player: { x: number; y: number } };
    st.cards.found = []; st.cards.loot = { id: 10, x: st.player.x, y: st.player.y };
  });
  await wait(page, 2);
  await expect(page.locator('.card-veil')).toHaveAttribute('data-complete', 'true', { timeout: 40000 });
  await shot(page, '05-carta-10-firma-imitada');
});

test('celebración de la zona 6: EL UMBRAL', async ({ page }) => {
  const z = recienLlegadoZ5(); z.monte.entradaVista = true;
  await cargarGuardado(page, z);
  await open(page, QUERY);
  for (const [t, n] of [[2, '14a-umbral-celebracion'], [5, '14b-umbral-celebracion']] as const) {
    await page.evaluate(t => { const s = window.game!.state as { mode: string; celebration: unknown }; s.mode = 'zone'; s.celebration = { zone: 6, t }; window.game!.step(2, true); }, t);
    await page.waitForTimeout(400);
    await shot(page, n);
  }
  await expect(page.locator('.cine-name')).toHaveText('EL UMBRAL');
});

/** Cuadros por segundo del navegador (rAF) con el reloj real: indicativo (SwiftShader, sin GPU). */
async function fps(page: Page, ms = 4000): Promise<number> {
  return page.evaluate(d => new Promise<number>(res => {
    let n = 0; const t0 = performance.now();
    const f = (): void => { n++; if (performance.now() - t0 < d) requestAnimationFrame(f); else res(n * 1000 / (performance.now() - t0)); };
    requestAnimationFrame(f);
  }), ms);
}

test('rendimiento: fps en la arena fase 2 con el reloj real (software GL, indicativo)', async ({ page }) => {
  await cargarGuardado(page, conEntradaPagada());
  await open(page, 'seed=7&persist=1&scene=play');
  await page.evaluate(() => window.game!.joystick(0, -1));
  await expect.poll(() => page.evaluate(() => window.game!.scene), { timeout: 60_000 }).toBe('arena');
  await page.evaluate(() => {
    const g = window.game!; const c = g.combate as unknown as C;
    g.joystick(0, 0); g.hold('Space', true); setTimeout(() => g.hold('Space', false), 200);
    c.jefe.fase = 2; c.jefe.vida = 140;
  });
  await page.waitForTimeout(3000);
  const a = await fps(page);
  console.log(`FPS arena fase 2: ${a.toFixed(1)}`);
  await shot(page, '09b-arena-fase2-tiempo-real');
  expect(a).toBeGreaterThan(0);
});

const ORDEN = ['vendedor', 'lenador', 'cazador', 'vendedor_2', 'cajera', 'lenador_2', 'cazador_2', 'carretero', 'lenador_3', 'cajera_2', 'cazador_3', 'carretero_2'];

test('rendimiento: fps en la base con 12 contrataciones con el reloj real (software GL, indicativo)', async ({ page }) => {
  const mejoras = balance.upgrades as { id: string; requires: string[] }[];
  const ids = new Set<string>();
  const ver = (id: string): void => { if (ids.has(id)) return; ids.add(id); mejoras.find(m => m.id === id)?.requires.forEach(ver); };
  ORDEN.forEach(ver);
  const s = newState(datos, 7);
  s.upgrades.bought = [...ids]; s.world.deepest = 5;
  const [bx, by] = layout.player.start as number[];
  s.player.x = bx; s.player.y = by;
  await cargarGuardado(page, s);
  await open(page, 'seed=7&persist=1&scene=play');
  await page.waitForTimeout(3000);
  const f = await fps(page);
  console.log(`FPS base 12 contrataciones: ${f.toFixed(1)}`);
  await shot(page, '16b-base-12-tiempo-real');
  expect(f).toBeGreaterThan(0);
});
