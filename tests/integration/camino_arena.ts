// Recorridos de la arena que comparten las pruebas de navegador: abrir con la entrada pagada, entrar por el portón y caer.
import { expect, type Page } from '@playwright/test';
import { balance, layout, open, walkTo } from './ayuda';
import { cargarGuardado, conEntradaPagada } from './preparados';

export const QUERY = '?manual=1&seed=7&persist=1&scene=play';
export type A = { paid: boolean; deaths: number; inside: boolean; won: boolean; cabinAt: number | null; progress: { coins: number; items: Record<string, number> } };
export const arena = (page: Page): Promise<A> => page.evaluate(() => (window.game!.state as { arena: A }).arena);
export const abrir = async (page: Page, g = conEntradaPagada()): Promise<string[]> => { await cargarGuardado(page, g); return open(page, QUERY); };

export async function entrar(page: Page): Promise<void> {
  await page.evaluate(() => {
    const g = window.game!;
    g.joystick(0, -1);
    for (let i = 0; i < 900 && g.scene !== 'arena'; i++) g.step(1, false);
    g.joystick(0, 0);
    g.step(2, true);
  });
  expect(await page.evaluate(() => window.game!.scene)).toBe('arena');
}

/** Quieto en la arena hasta que el combate marca la caída (el jefe acaba tumbándolo); la pantalla de caída queda abierta. */
export async function llevarHastaCaida(page: Page): Promise<void> {
  const cayo = await page.evaluate(() => {
    const g = window.game!;
    type C = { resultado: string; jefe: { estado: string } };
    const c = (): C => g.combate as C;
    g.hold('Space', true);
    for (let i = 0; i < 60 && c().jefe.estado === 'SENTADO'; i++) g.step(1, false);
    g.hold('Space', false);
    for (let n = 0; n < 60 * 240 && c().resultado !== 'caida'; n++) {
      const j = c().jefe as unknown as { x: number; y: number; estado: string };
      const p = (g.combate as unknown as { jugador: { x: number; y: number } }).jugador;
      const d = Math.hypot(j.x - p.x, j.y - p.y);
      if ((j.estado === 'NEUTRAL' || j.estado === 'RECUPERACION') && d > 48) g.joystick((j.x - p.x) / d, (j.y - p.y) / d); else g.joystick(0, 0);
      g.step(1, false);
    }
    g.joystick(0, 0);
    g.step(1, true);
    return c().resultado === 'caida';
  });
  expect(cayo, 'el jefe no tumbó al jugador quieto en 240 s').toBe(true);
  await expect(page.locator('.cb-caida')).toBeVisible();
}

/** Cae y atraviesa la pantalla de caída con un toque; vuelve al mundo. */
export async function caer(page: Page): Promise<void> {
  await llevarHastaCaida(page);
  await page.waitForTimeout(1300);
  await page.locator('.cb-caida').click();
  await expect.poll(() => page.evaluate(() => window.game!.scene)).toBe('play');
  await expect(page.locator('.cb-caida')).toHaveCount(0);
  await page.evaluate(() => window.game!.step(2, true));
}

/** Vence con la ayuda de pruebas: el HUD se apaga, sube el blanco y entra la película (no se abre ninguna carta). */
export async function vencer(page: Page): Promise<void> {
  await page.evaluate(() => window.game!.__vencerJefe!());
  expect(await page.evaluate(() => window.game!.scene)).toBe('final');
  await expect.poll(() => page.evaluate(() => window.game!.cinematica?.fase), { timeout: 15000 }).toBe('pelicula');
}

const entradaItems = (): Record<string, number> => {
  const it = (balance.arena as { entry: { items: Record<string, number> } }).entry.items;
  return Object.fromEntries(Object.entries(it).map(([k, n]) => [k === 'firewood_any' ? 'wood' : k, n]));
};

/** Junta la entrada en el almacén, camina al círculo del portón y la paga de verdad. */
export async function pagarEntrada(page: Page): Promise<void> {
  await page.evaluate(items => {
    const g = window.game!; const s = g.state as { stock: Record<string, number> };
    for (const [k, v] of Object.entries(items)) s.stock[k] = (s.stock[k] ?? 0) + v;
    g.step(1, false);
  }, entradaItems());
  const [cx, cy] = layout.landmarks.arena_circle as number[];
  await walkTo(page, cx, cy, 3);
  await page.evaluate(() => { const g = window.game!; for (let i = 0; i < 60 * 40 && !(g.state as { arena: { paid: boolean } }).arena.paid; i++) g.step(1, false); g.step(1, true); });
  expect((await arena(page)).paid, 'la entrada se pagó').toBe(true);
}
