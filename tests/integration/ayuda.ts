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
  counter: { meat: string[] };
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
