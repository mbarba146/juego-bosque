// Ayudantes de las pruebas de integración: abrir el build de un solo archivo y manejar el hook window.game.
import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Datos del juego, leídos del disco (Playwright carga ESM y no importa JSON sin atributos). */
const leer = (f: string) => JSON.parse(readFileSync(`data/${f}`, 'utf8'));
export const balance = leer('balance.json');
export const layout = leer('mundo_layout.json');

/** iPhone 11: 414×896 pt, factor 2, táctil. */
export const IPHONE_11 = { viewport: { width: 414, height: 896 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } as const;

/**
 * Carpeta de capturas de una prueba: relativa al worktree que se prueba (no al checkout principal). La variable de entorno
 * CAPTURAS_V3 la cambia (por ejemplo, para dejar las capturas en otra carpeta).
 */
export const carpetaCapturas = (sub: string): string => resolve(process.env.CAPTURAS_V3 ?? 'docs/capturas/v3', sub);

export const build = (query: string): string => `${pathToFileURL(resolve('dist-single/index.html')).href}?${query}`;

/** Abre el build y junta los errores de página y de consola. */
export async function open(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(build(query));
  // Hasta que el juego instala el hook, window.game es otra cosa: se espera a su método step.
  await expect.poll(() => page.evaluate(() => typeof window.game?.step), { timeout: 20000 }).toBe('function');
  return errors;
}

/** Empieza a jugar desde el título. */
export async function start(page: Page): Promise<void> {
  await page.evaluate(() => { window.game!.press('Enter'); window.game!.step(1); });
}

/** Vista parcial del estado que leen las pruebas. */
export interface Snap {
  t: number; coins: number; groundCoins: number; mode: string;
  player: { x: number; y: number };
  carry: string[];
  upgrades: { bought: string[] };
  cards: { found: number[]; loot: { id: number; x: number; y: number } | null; open: number | null };
  stats: { trees: number; animals: number; sales: number };
  trees: { id: number; x: number; y: number; alive: boolean; zone: number }[];
  animals: { id: number; kind: string; x: number; y: number; alive: boolean; zone: number }[];
  stock: Record<string, number>;
  customers: { id: number; phase: string; scarf: boolean }[];
}

export const snap = (page: Page): Promise<Snap> => page.evaluate(() => JSON.parse(JSON.stringify(window.game!.state)) as Snap);

/** Camina con el joystick hasta quedar a menos de `tol` px de (x, y); devuelve los pasos usados. */
export function walkTo(page: Page, x: number, y: number, tol = 3, max = 3000): Promise<number> {
  return page.evaluate(({ x, y, tol, max }) => {
    const g = window.game!;
    let n = 0;
    for (; n < max; n++) {
      const p = (g.state as { player: { x: number; y: number } }).player;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d <= tol) break;
      g.joystick((x - p.x) / d, (y - p.y) / d);
      g.step(1, false);
    }
    g.joystick(0, 0);
    g.step(1, true);
    return n;
  }, { x, y, tol, max });
}

/** Deja pasar n pasos del juego y dibuja al final. */
export const wait = (page: Page, n: number): Promise<void> => page.evaluate(k => window.game!.step(k, true), n);

/** Lo que devuelve la corrida guiada al detenerse (carta, celebración, plan cumplido o pasos agotados). */
export interface Corrida {
  pasos: number; mode: string; coins: number; bought: string[]; carry: string[]; found: number[];
  deepest: number; stats: { trees: number; animals: number; sales: number }; x: number; y: number;
}

/**
 * Un jugador automático que solo usa el joystick y sigue `plan` en orden (como src/game/bot.ts): tala, lleva la carga
 * al mostrador y SE QUEDA ahí mientras haya fila y algo que cobrar, recoge las monedas y va al círculo de la siguiente
 * compra cuando le alcanza. Corre dentro de la página para no pagar un viaje por paso. Se detiene al caer una carta,
 * al abrirse una celebración o al cumplir el plan.
 */
export function jugarPlan(page: Page, plan: string[], maxSteps = 60 * 60 * 25): Promise<Corrida> {
  const ups = (balance.upgrades as { id: string; coins: number; wood: number; effect: { carry_capacity?: number } }[])
    .filter(u => plan.includes(u.id));
  return page.evaluate(({ plan, ups, layout, baseCap, range, maxSteps }) => {
    const g = window.game!;
    type S = { mode: string; coins: number; groundCoins: number; carry: string[]; stock: Record<string, number>;
      player: { x: number; y: number }; upgrades: { bought: string[]; progress: Record<string, { coins: number; items: Record<string, number> }> };
      trees: { x: number; y: number; alive: boolean; zone: number }[]; world: { deepest: number };
      customers: { phase: string; scarf: boolean }[]; cards: { found: number[]; loot: { x: number; y: number } | null };
      stats: { trees: number; animals: number; sales: number } };
    const st = (): S => g.state as S;
    const dist = (a: { x: number; y: number }, x: number, y: number): number => Math.hypot(a.x - x, a.y - y);
    const cn = layout.counter;
    let stayT = 0;
    let n = 0;
    for (; n < maxSteps; n++) {
      const s = st();
      if (s.mode === 'resume') { g.joystick(0, 0); g.step(1, false); continue; }
      if (s.mode !== 'play') break;
      const next = plan.find(id => !s.upgrades.bought.includes(id));
      if (!next) break;
      const up = ups.find(u => u.id === next)!;
      const paid = s.upgrades.progress[next] ?? { coins: 0, items: {} };
      const wood = s.carry.filter(i => i === 'wood').length + (s.stock.wood ?? 0) + (paid.items.wood ?? 0);
      const cap = Math.max(baseCap, ...ups.filter(u => s.upgrades.bought.includes(u.id)).map(u => u.effect.carry_capacity ?? 0));
      const p = s.player;
      const atStand = dist(p, cn.stand_x, cn.stand_y) < 30;
      const queue = s.customers.some(c => !c.scarf);
      const sellable = Object.values(s.stock).reduce((a, b) => a + b, 0) > 0;
      let tx: number, ty: number, reach = 10;
      const circle = layout.upgrade_circles[next] as number[];
      if (s.coins >= up.coins - paid.coins && wood >= up.wood) { tx = circle[0]; ty = circle[1]; reach = 3; stayT = 0; }
      else if (s.cards.loot) { tx = s.cards.loot.x; ty = s.cards.loot.y; reach = 4; } // el sobre de la carta se recoge al pasar
      else if (s.groundCoins > 0 && (s.coins + s.groundCoins >= up.coins - paid.coins) && dist(p, cn.coin_x, cn.coin_y) < 140) { tx = cn.coin_x; ty = cn.coin_y; reach = 3; }
      else if (atStand && (s.carry.length > 0 || (queue && sellable && stayT < 25))) { tx = cn.stand_x; ty = cn.stand_y; reach = 3; if (s.carry.length === 0) stayT += 1 / 60; }
      else if (s.carry.length >= cap - 1) { tx = cn.stand_x; ty = cn.stand_y; reach = 3; stayT = 0; }
      else {
        const t = s.trees.filter(t => t.alive && t.zone <= s.world.deepest)
          .sort((a, b) => dist(p, a.x, a.y) - dist(p, b.x, b.y))[0];
        if (t) { tx = t.x; ty = t.y; reach = range; } else { tx = cn.stand_x; ty = cn.stand_y; reach = 3; }
      }
      const d = Math.hypot(tx - p.x, ty - p.y);
      if (d > reach) g.joystick((tx - p.x) / d, (ty - p.y) / d); else g.joystick(0, 0);
      g.step(1, false);
    }
    g.joystick(0, 0);
    g.step(1, true);
    const s = st();
    return { pasos: n, mode: s.mode, coins: s.coins, bought: s.upgrades.bought, carry: s.carry, found: s.cards.found,
      deepest: s.world.deepest, stats: s.stats, x: s.player.x, y: s.player.y };
  }, { plan, ups, layout, baseCap: balance.player.carry_capacity as number, range: (balance.player.action_range as number) - 6, maxSteps });
}

/** Lee con toques de verdad cada carta que cae y sigue jugando hasta que `listo` dé true o no haya carta que leer. */
export async function corridaLeyendo(page: Page, plan: string[], listo: (r: Corrida) => boolean): Promise<Corrida> {
  let r = await jugarPlan(page, plan);
  for (let ronda = 0; ronda < 14 && !listo(r) && r.mode === 'card'; ronda++) {
    const veil = page.locator('.card-veil');
    await expect(veil).toBeVisible();
    await page.waitForTimeout(500);
    await veil.click(); // completa el texto
    await page.waitForTimeout(500);
    await veil.click(); // cierra
    await expect(veil).toBeHidden();
    r = await jugarPlan(page, plan);
  }
  return r;
}
