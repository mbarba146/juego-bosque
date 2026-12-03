// B6: la base y el campamento con 0, 3, 7 y 12 contrataciones (414x896 a escala 2, build completo), la aparición a medias,
// el texto de la carbonera y que las texturas no crecen con las 12 contrataciones.
// Salida: $CAPTURAS_B6 (por omisión docs/capturas/v3b/juego). Comando: ver docs/informes-v3b/B6.md.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { IPHONE_11, balance, layout, open, start, wait } from './ayuda';

test.use(IPHONE_11);
const SALIDA = process.env.CAPTURAS_B6 ?? 'docs/capturas/v3b/juego';
mkdirSync(SALIDA, { recursive: true });
const ORDEN = ['vendedor', 'lenador', 'cazador', 'vendedor_2', 'cajera', 'lenador_2', 'cazador_2', 'carretero', 'lenador_3', 'cajera_2', 'cazador_3', 'carretero_2'];
type Mejora = { id: string; requires: string[] };
const mejoras = balance.upgrades as Mejora[];

/** Las mejoras que hay que tener comprar `ids` (ellas y toda su cadena de requisitos). */
function conRequisitos(ids: string[]): string[] {
  const out = new Set<string>();
  const ver = (id: string): void => { if (out.has(id)) return; out.add(id); mejoras.find(m => m.id === id)?.requires.forEach(ver); };
  ids.forEach(ver);
  return [...out];
}

/** Jugando con n contrataciones, parado en (x, y), esperando a que terminen de aparecer las piezas. */
async function preparar(page: Page, n: number, x: number, y: number, espera = 150, extra: string[] = []): Promise<string[]> {
  const errores = await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(({ ids, x, y }) => {
    const s = window.game!.state as { upgrades: { bought: string[] }; world: { deepest: number }; player: { x: number; y: number } };
    s.upgrades.bought = ids;
    s.world.deepest = 5;
    s.player.x = x; s.player.y = y;
  }, { ids: conRequisitos([...extra, ...ORDEN.slice(0, n)]), x, y });
  await wait(page, espera);
  // En modo manual los temporizadores corren con el reloj real: se deja pasar lo que dura la aparición (600 ms) y se redibuja.
  await page.waitForTimeout(1200);
  await wait(page, 2);
  return errores;
}

const [bx, by] = layout.player.start as number[];
const camp = { x: 180, y: 1540 };
/** Para estar en el campamento con 0 contrataciones hay que haber abierto el camino (si no, el jugador no pasa de la zona 2). */
const CAMINO = ['camino_z3'];

for (const n of [0, 3, 7, 12]) {
  test(`base con ${n} contrataciones`, async ({ page }) => {
    const errores = await preparar(page, n, bx, by);
    await page.screenshot({ path: `${SALIDA}/base-${n}.png` });
    expect(errores).toEqual([]);
  });
  test(`campamento con ${n} contrataciones`, async ({ page }) => {
    const errores = await preparar(page, n, camp.x, camp.y, 150, CAMINO);
    await page.screenshot({ path: `${SALIDA}/campamento-${n}.png` });
    expect(errores).toEqual([]);
  });
}

test('base: el flanco izquierdo con 12 contrataciones (carbonera, leñeras, ahumadero)', async ({ page }) => {
  await preparar(page, 12, 80, by - 20);
  await page.screenshot({ path: `${SALIDA}/base-12-oeste.png` });
});

for (const [lado, x] of [['oeste', 90], ['este', 270]] as const) {
  test(`campamento con 12 contrataciones: ${lado}`, async ({ page }) => {
    await preparar(page, 12, x, camp.y, 150, CAMINO);
    await page.screenshot({ path: `${SALIDA}/campamento-12-${lado}.png` });
  });
}

test('la pieza aparece a medias (polvo y martillazo) cuando se contrata a la vista', async ({ page }) => {
  await preparar(page, 0, bx, by - 10);
  await page.evaluate(() => { (window.game!.state as { upgrades: { bought: string[] } }).upgrades.bought.push('vendedor'); });
  await wait(page, 1);
  await page.waitForTimeout(260); // entre el primer y el segundo martillazo
  await wait(page, 1);
  await page.screenshot({ path: `${SALIDA}/aparicion-base.png` });
  await page.waitForTimeout(700);
  await wait(page, 2);
  await page.screenshot({ path: `${SALIDA}/aparicion-base-fin.png` });
});

test('el texto de la carbonera sale al acercarse: fría al inicio', async ({ page }) => {
  const [tx, ty] = layout.structures.carbonera_tacto as number[];
  await preparar(page, 0, tx + 6, ty + 6, 40);
  await page.screenshot({ path: `${SALIDA}/carbonera-texto.png` });
});

test('con las 12 contrataciones el número de texturas no crece tras 600 cuadros', async ({ page }) => {
  await preparar(page, 12, bx, by);
  const texturas = () => page.evaluate(() => window.game!.__texturas!());
  await wait(page, 60);
  const antes = await texturas();
  await wait(page, 600);
  expect(await texturas()).toBe(antes);
});
