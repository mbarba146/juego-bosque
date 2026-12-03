// Carretillas (plan-v3 §1c): capturas a 414x896 de los carreteros, el puesto de acopio y la carga.
import { test, type Page } from '@playwright/test';
import { IPHONE_11, carpetaCapturas, layout, open, start, wait } from './ayuda';

test.use(IPHONE_11);

const CARPETA = carpetaCapturas('carretillas');
const BASE = ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'carretero', 'carretero_2'];

interface Mut {
  upgrades: { bought: string[] }; world: { deepest: number }; dropBox: string[];
  player: { x: number; y: number }; employees: { kind: string; phase: string; x: number; y: number; carry: string[] }[];
}

const preparar = (page: Page, tipos: string[], n: number) => page.evaluate(({ BASE, tipos, n }) => {
  const s = window.game!.state as unknown as Mut;
  for (const id of BASE) if (!s.upgrades.bought.includes(id)) s.upgrades.bought.push(id);
  s.world.deepest = 4;
  s.dropBox.length = 0;
  for (let i = 0; i < n; i++) s.dropBox.push(tipos[i % tipos.length]);
}, { BASE, tipos, n });

const ir = (page: Page, x: number, y: number) => page.evaluate(({ x, y }) => {
  const s = window.game!.state as unknown as Mut;
  s.player.x = x; s.player.y = y;
}, { x, y });

const fotos = async (page: Page, nombre: string) => { await wait(page, 2); await page.screenshot({ path: `${CARPETA}/${nombre}.png` }); };

test('carretillas: esperando, puesto con tres tipos, puesto lleno, carreta cargada y cruce', async ({ page }) => {
  const errores = await open(page, 'manual=1&seed=7');
  await start(page);
  const [bx, by] = layout.landmarks.drop_box as number[];
  await preparar(page, [], 0);
  await ir(page, bx + 40, by + 30);
  await wait(page, 30);
  await fotos(page, '1_esperando');
  // Tres tipos en el puesto: menos de 20 piezas y sin pasar load_wait_s.
  await preparar(page, ['wood_oak', 'meat_deer', 'wood_birch'], 9);
  await fotos(page, '2_puesto_tres_tipos');
  // Lleno.
  await preparar(page, ['wood_oak', 'meat_deer', 'wood_birch'], 200);
  await fotos(page, '4_puesto_lleno');
  // Salen: carreta cargada y cruce en los carriles.
  await wait(page, 60 * 3);
  await ir(page, 140, 1700);
  await fotos(page, '5_carreta_cargada');
  await wait(page, 60 * 8);
  await ir(page, 140, 2200);
  await fotos(page, '3_cruce_carriles');
  if (errores.length) throw new Error(errores.join('\n'));
});
