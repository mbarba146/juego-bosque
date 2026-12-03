// R8c: capturas del purgatorio (414x896 a escala 2, build completo): carta 8 y 12 abiertas con su título nuevo, el árbol blanco
// ("Fue alguien."), un empleado ("Yo también firmé.") y la base con 12 contrataciones (listón rojo).
// Salida: $CAPTURAS_R8C (por omisión docs/capturas/v3b/juego). Comando: ver docs/informes-v3b/R8c.md.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { IPHONE_11, balance, layout, open, start, wait } from './ayuda';
import { QUERY } from './camino_arena';
import { newState } from '../../src/game/estado';
import { cargarGuardado, datos, recienLlegadoZ5 } from './preparados';

test.use(IPHONE_11);
const SALIDA = process.env.CAPTURAS_R8C ?? 'docs/capturas/v3b/juego';
mkdirSync(SALIDA, { recursive: true });
const ORDEN = ['vendedor', 'lenador', 'cazador', 'vendedor_2', 'cajera', 'lenador_2', 'cazador_2', 'carretero', 'lenador_3', 'cajera_2', 'cazador_3', 'carretero_2'];
type Mejora = { id: string; requires: string[] };
const mejoras = balance.upgrades as Mejora[];

function conRequisitos(ids: string[]): string[] {
  const out = new Set<string>();
  const ver = (id: string): void => { if (out.has(id)) return; out.add(id); mejoras.find(m => m.id === id)?.requires.forEach(ver); };
  ids.forEach(ver);
  return [...out];
}

type Mut = { upgrades: { bought: string[] }; world: { deepest: number }; player: { x: number; y: number }; cards: { found: number[]; open: number | null }; mode: string };

async function jugando(page: Page, n: number, leidas: number[], x: number, y: number): Promise<string[]> {
  const errores = await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(({ ids, leidas, x, y }) => {
    const s = window.game!.state as unknown as Mut;
    s.upgrades.bought = ids; s.world.deepest = 5; s.cards.found = leidas; s.player.x = x; s.player.y = y;
  }, { ids: conRequisitos(ORDEN.slice(0, n)), leidas, x, y });
  await wait(page, 150);
  await page.waitForTimeout(1200);
  await wait(page, 2);
  return errores;
}

for (const id of [8, 12]) {
  test(`carta ${id} abierta con su título nuevo`, async ({ page }) => {
    const [bx, by] = layout.player.start as number[];
    const errores = await jugando(page, 0, Array.from({ length: id }, (_, i) => i + 1), bx, by);
    await page.evaluate(n => { const s = window.game!.state as unknown as Mut; s.cards.open = n; s.mode = 'card'; (s as unknown as { events: unknown[] }).events.push({ t: 'card_open', id: n }); }, id);
    await wait(page, 3);
    await page.waitForTimeout(id === 8 ? 12000 : 20000); // la carta se escribe letra a letra
    await page.screenshot({ path: `${SALIDA}/r8-carta-${id}.png` });
    expect(errores).toEqual([]);
  });
}

test('árbol blanco: "Fue alguien."', async ({ page }) => {
  const enc = layout.landmarks.encino as number[];
  const s = recienLlegadoZ5();
  s.cards.found = Array.from({ length: 14 }, (_, i) => i + 1);
  s.player.x = enc[0]; s.player.y = enc[1] + 14;
  s.trees = newState(datos, 7).trees;
  s.monte.entradaVista = true;
  await cargarGuardado(page, s);
  await open(page, QUERY);
  await page.evaluate(() => window.game!.step(3, true));
  await wait(page, 2);
  await page.screenshot({ path: `${SALIDA}/r8-arbol-fue-alguien.png` });
});

test('empleado: "Yo también firmé."', async ({ page }) => {
  const [bx, by] = layout.player.start as number[];
  const errores = await jugando(page, 3, [1, 2, 3, 4, 5, 6, 7, 8], bx, by);
  const e = await page.evaluate(() => (window.game!.state as unknown as { employees: { x: number; y: number }[] }).employees[0]);
  expect(e).toBeTruthy();
  await page.evaluate(({ x, y }) => { const s = window.game!.state as unknown as Mut; s.player.x = x; s.player.y = y + 14; }, e);
  await wait(page, 3);
  await page.screenshot({ path: `${SALIDA}/r8-empleado-firme.png` });
  expect(errores).toEqual([]);
});

test('base con 12 contrataciones: listón rojo', async ({ page }) => {
  const [bx, by] = layout.player.start as number[];
  const errores = await jugando(page, 12, [], bx, by);
  await page.screenshot({ path: `${SALIDA}/r8-base-12-liston.png` });
  expect(errores).toEqual([]);
});
